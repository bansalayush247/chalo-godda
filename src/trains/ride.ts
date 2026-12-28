import { Kit } from '../models';
import { num, obj, type Carrier, type Play, type Stage, type Use } from '../play';
import { Cabin } from './cabin';
import type { Dispatcher, Train } from './dispatch';
import type { Rake, Unit } from './fleet';
import { BEYOND } from './line';
import { FLOOR } from './stock';
import { RISE, type Platforms } from './station';
import { clock, visits, type Service, type Visit } from './timetable';

export interface Goal { hi: string; en: string; km: number; fare: number }
/** Stations down the line with their real distances; the unreserved fares are typical ones. */
export const GOALS: Goal[] = [
  { hi: 'कठौन हॉल्ट', en: 'Kathoun Halt', km: 7, fare: 10 },
  { hi: 'पोड़ैयाहाट', en: 'Poreyahat', km: 17, fare: 10 },
  { hi: 'गंगवारा हॉल्ट', en: 'Gangwara Halt', km: 26, fare: 10 },
  { hi: 'हंसडीहा', en: 'Hansdiha', km: 32, fare: 15 },
  { hi: 'दुमका', en: 'Dumka', km: 73, fare: 25 },
];
const FINE = 250;
/** Hours a ticket stays good for. */
const GOOD = 5;
const PACE = 40;

export const paper = (color = '#e9d9a0'): ReturnType<Kit['mesh']> => new Kit().box(0.09, 0.004, 0.14, color, 0, 0, 0).box(0.07, 0.002, 0.02, '#6b2f2a', 0, 0.003, -0.04).box(0.07, 0.002, 0.008, '#3a332b', 0, 0.003, 0).box(0.05, 0.002, 0.008, '#3a332b', 0, 0.003, 0.03).mesh();

/** Boarding, sitting by the window, the ticket check, the trip beyond the map and getting off again. */
export class Ride {
  readonly saved: { to: number; until: number; rides: number };
  train: Train | null = null;
  private cabin: Cabin | null = null;
  private seat: Carrier | null = null;
  private door: { train: Train; unit: Unit; ahead: number; east: 1 | -1 } | null = null;
  private checked = false;
  private close = true;
  private turn = 0;
  private hush = 0;
  private wait = 0;
  private moving = false;
  readonly use: Use;

  constructor(private play: Play, private d: Dispatcher, private rakes: Map<Train, Rake>, private station: Platforms, private sync: () => void, private fade: (on: boolean, en?: string, hi?: string) => void) {
    this.saved = play.state('trains', (raw) => { const o = obj(raw); return { to: Math.round(num(o.to, -1, -1, GOALS.length - 1)), until: num(o.until, 0, 0, 1e8), rides: Math.round(num(o.rides, 0, 0, 1e6)) }; });
    play.goods.set('railticket', { en: 'Train ticket', hi: 'रेल टिकट', kind: 'paper', color: '#e9d9a0' });
    this.use = { x: 0, z: 0, r: 1.7, en: '', hi: '', when: () => this.door !== null && !this.train, run: () => this.board() };
    play.uses.add(this.use);
    play.key('KeyC', () => { if (this.train) this.close = !this.close; });
  }
  get now(): number { return this.play.day * 24 + this.play.hour; }
  get ticket(): Goal | null { return this.saved.to >= 0 && this.saved.until > this.now ? GOALS[this.saved.to] : null; }
  /** Notes a ticket the player has paid for. */
  issue(i: number): void {
    if (this.saved.to >= 0) this.play.take('railticket');
    Object.assign(this.saved, { to: i, until: this.now + GOOD });
    this.play.give('railticket');
  }
  private spend(): void {
    if (this.saved.to >= 0) this.play.take('railticket');
    Object.assign(this.saved, { to: -1, until: 0 });
  }

  /** Finds the open door the player stands at. */
  private seek(): void {
    const { me } = this.play;
    this.door = null;
    if (this.train || me.carrier || me.ride || me.room) return;
    let best = 2.6;
    for (const [train, rake] of this.rakes) {
      if (train.phase !== 'at' || rake.near > 40 || !train.visit.out) continue;
      const { east } = this.station.side[train.face];
      for (const q of rake.doors()) {
        const p = rake.point(q.unit, east * 2.2, 0, q.ahead);
        const gap = Math.hypot(p.x - me.x, p.z - me.z);
        if (gap > best || Math.abs(me.y - p.y - RISE) > 0.9) continue;
        best = gap;
        this.door = { train, unit: q.unit, ahead: q.ahead, east };
        const s = train.visit.out;
        Object.assign(this.use, { x: p.x, z: p.z, y: me.y, en: `Board ${s.no} to ${s.to[1]}, leaves ${clock(train.visit.outAt)}`, hi: `${s.no} ${s.to[0]} में चढ़िए, ${clock(train.visit.outAt)}` });
      }
    }
  }

  private async board(): Promise<void> {
    const { play, door } = this;
    if (!door) return;
    if (!door.unit.car.seats) {
      play.say('This coach is air-conditioned and reserved. Please use a coach with barred windows.', 'यह एसी आरक्षित डिब्बा है। खिड़की में जाली वाले डिब्बे में बैठिए।');
      return;
    }
    const { me } = play;
    const rake = this.rakes.get(door.train);
    if (!rake) return;
    this.d.lock = door.train;
    await play.act(async (s) => {
      const [out, foot, inside] = [rake.point(door.unit, door.east * 2.35, RISE, door.ahead), rake.point(door.unit, door.east * 1.7, FLOOR - 0.2, door.ahead), rake.point(door.unit, door.east * 0.95, FLOOR, door.ahead)];
      await s.go('me', out.x, out.z, 1.7);
      await s.face('me', inside.x, inside.z);
      me.human.act('reach', 0.7);
      play.tone([180], 0.08, 0.02);
      for (const [a, b] of [[out, foot], [foot, inside]]) await s.tween(0.5, (t) => { Object.assign(me, { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t, v: 1.2 }); });
      this.fade(true);
      await s.wait(0.35);
      this.sit(door.train, door.unit, -1);
      this.fade(false);
      await s.wait(0.2);
    });
    if (this.d.lock === door.train) this.d.lock = null;
    if (!this.train) return;
    const go = door.train.visit.out;
    if (go) play.say(`${go.en} leaves at ${clock(door.train.visit.outAt)}. T moves the clock one hour, E gets off.`, `${go.hi} ${clock(door.train.visit.outAt)} बजे चलेगी। T से घड़ी आगे, E से उतरिए।`);
  }

  /** Puts the player on the window seat. run: 1 when the train heads north. */
  private sit(train: Train, unit: Unit, run: 1 | -1): void {
    const { play } = this;
    this.cabin?.free();
    this.cabin = new Cabin(play, unit, 1, run, (Math.abs(Math.round(train.visit.inAt * 7)) % 900) + 3);
    this.train = train;
    this.checked = run > 0;
    this.turn = unit.h;
    this.hush = 0;
    const { chair } = this.cabin;
    const seat: Carrier = {
      en: 'Get off', hi: 'उतरिए', seated: true, dist: 0.02,
      pose: () => {
        const rake = this.rakes.get(train);
        const p = rake ? rake.point(unit, chair.x - (this.close ? 0.2 : 0), FLOOR, -chair.z) : { x: play.me.x, y: play.me.y, z: play.me.z };
        return { x: p.x, y: p.y - (this.close ? 0.7 : 0), z: p.z, h: unit.h + chair.turn };
      },
      leave: () => void this.leave(),
    };
    this.seat = seat;
    play.me.carrier = seat;
    play.me.human.pose('sit', 0.45);
    Object.assign(play.cam, { yaw: unit.h + (run > 0 ? 0.92 : Math.PI - 0.92), pitch: -0.1, idle: 0 });
    this.follow();
  }
  /** Keeps the player on the seat after the train has moved in this frame. */
  private follow(): void {
    const { me } = this.play;
    if (!this.seat || me.carrier !== this.seat) return;
    Object.assign(me, this.seat.pose());
    me.human.object.position.set(me.x, me.y, me.z);
    me.human.object.rotation.set(0, -me.h, 0);
    me.human.object.visible = !this.close;
    this.seat.dist = this.close ? 0.02 : 0.95;
    const u = this.cabin?.unit;
    if (u) { this.play.cam.yaw += Math.atan2(Math.sin(u.h - this.turn), Math.cos(u.h - this.turn)); this.turn = u.h; }
  }
  private stand(): void {
    const { me } = this.play;
    me.carrier = null;
    me.human.pose('stand');
    me.human.object.visible = true;
    this.cabin?.free();
    this.cabin = this.seat = this.train = null;
  }

  /** E on the seat: down to the platform when the train stands, otherwise a choice. */
  private async leave(): Promise<void> {
    const { play, train } = this;
    if (!train || play.busy) return;
    if (train.phase === 'at') return this.alight();
    if (train.phase === 'coming') { play.say('The train is still moving. It stops at Godda in a moment.', 'गाड़ी अभी चल रही है। गोड्डा में रुकने दीजिए।'); return; }
    if (this.moving) return;
    this.moving = true;
    const i = await play.menu('The train is moving. Nobody gets off now.', 'गाड़ी चल रही है, अभी उतरना मना है', [{ en: 'Keep looking out of the window', hi: 'खिड़की से बाहर देखिए' }, { en: 'Doze until you are back in Godda', hi: 'झपकी लीजिए, आँख गोड्डा लौटकर खुलेगी' }]);
    this.moving = false;
    if (i !== 1) return;
    if (!this.checked) await this.inspect();
    if (this.train === train && train.phase === 'leaving') await this.away();
  }
  private async alight(word = ''): Promise<void> {
    const { play, train, cabin } = this;
    const rake = train && this.rakes.get(train);
    if (!train || !cabin || !rake) return;
    const { me } = play;
    const { east } = this.station.side[train.face];
    const unit = cabin.unit;
    const ahead = rake.doors().filter((q) => q.unit === unit).sort((a, b) => Math.abs(a.ahead + cabin.chair.z) - Math.abs(b.ahead + cabin.chair.z))[0]?.ahead ?? 0;
    this.d.lock = train;
    await play.act(async (s) => {
      this.fade(true);
      await s.wait(0.35);
      this.stand();
      const [inside, foot, out] = [rake.point(unit, east * 0.95, FLOOR, ahead), rake.point(unit, east * 1.7, FLOOR - 0.2, ahead), rake.point(unit, east * 2.7, RISE, ahead)];
      Object.assign(me, inside, { h: unit.h + (east * Math.PI) / 2, v: 0 });
      Object.assign(play.cam, { yaw: me.h, pitch: 0.2, idle: 0 });
      this.fade(false);
      for (const [a, b] of [[inside, foot], [foot, out]]) await s.tween(0.5, (t) => { Object.assign(me, { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t, v: 1.2 }); });
    });
    if (this.d.lock === train) this.d.lock = null;
    if (this.train === train) return;
    if (word) play.say(word, 'यह गाड़ी खाली होकर यार्ड जा रही है, कृपया उतर जाइए।');
  }

  /** The inspector walks up the coach. A good ticket gets a tick; without one there is a polite fine. */
  private async inspect(): Promise<void> {
    const { play, cabin } = this;
    if (!cabin) return;
    const { inspector: tte, chair } = cabin;
    const { me } = play;
    this.checked = true;
    const has = this.ticket;
    const z = chair.z;
    const { cam } = play;
    const swing = async (s: Stage, by: number, down: number): Promise<void> => {
      let [a, b] = [0, 0];
      await s.tween(0.7, (t) => { cam.yaw += by * t - a; cam.pitch += down * t - b; cam.idle = 0; [a, b] = [by * t, down * t]; });
    };
    const want = cabin.unit.h - Math.PI / 2 - cam.yaw;
    const by = Math.atan2(Math.sin(want), Math.cos(want));
    await play.act(async (s) => {
      tte.object.visible = true;
      tte.object.position.set(0, FLOOR, z + 5.2);
      const pad = new Kit().box(0.15, 0.02, 0.2, '#3a2f2a', 0, 0, 0).box(0.13, 0.01, 0.18, '#f2ecd8', 0, 0.012, 0).mesh();
      tte.hold(pad, 'left');
      play.say('Ticket, please.', 'टिकट दिखाइए।');
      play.speak('टिकट दिखाइए');
      await Promise.all([swing(s, by, 0.02), s.go(tte, 0, z + 0.1, 1.5)]);
      await s.face(tte, chair.x, z);
      tte.act('give', 1.4);
      const slip = paper();
      if (has) {
        me.human.act('give', 1.3);
        await s.wait(0.9);
        tte.hold(slip);
        tte.act('write', 1.5);
        await s.wait(1.4);
        play.tone([1500], 0.05, 0.03);
        play.say(`Ticket to ${has.en} is in order. Have a good journey.`, `${has.hi} का टिकट ठीक है। शुभ यात्रा!`);
        tte.act('give', 0.8);
      } else {
        const sum = Math.min(play.money, FINE + 10);
        await s.wait(0.6);
        play.say(`No ticket? The penalty is ₹${FINE} and the fare ₹10.`, `टिकट नहीं है? जुर्माना ₹${FINE} और किराया ₹10 लगेगा।`);
        tte.act('talk', 1.8);
        await s.wait(1.7);
        me.human.act('give', 1.2);
        if (sum) play.pay(sum);
        tte.act('write', 1.8);
        await s.wait(1.7);
        tte.hold(slip);
        tte.act('give', 1);
        play.say(sum < FINE + 10 ? `You gave what you had, ₹${sum}. He lets it be this once.` : `Paid ₹${sum}. Here is the receipt. Please buy a ticket next time.`, sum < FINE + 10 ? `जो था, ₹${sum}, दे दिया। इस बार छोड़ दिया।` : `₹${sum} की रसीद लीजिए। अगली बार टिकट ज़रूर लें।`);
      }
      await s.wait(0.9);
      tte.hold(null);
      slip.geometry.dispose();
      await Promise.all([swing(s, -by, -0.02), s.go(tte, 0, z - 4.6, 1.6)]);
      tte.object.visible = false;
      tte.hold(null, 'left');
      pad.geometry.dispose();
    });
  }

  /** The trip beyond the map: the clock moves on to the next real train that comes back to Godda. */
  private async away(): Promise<void> {
    const { play, d, train } = this;
    if (!train || this.moving) return;
    this.moving = true;
    const goal = this.ticket ?? GOALS[3];
    const back = (s: Service): boolean => (goal.km < 30 ? /^(73|53|63)/.test(s.no) : goal.km > 40 ? ['73493', '73491', '18603', '18619'].includes(s.no) : true);
    const there = this.now + goal.km / PACE;
    const home = visits(this.now, this.now + 80).filter((v) => v.in && back(v.in) && v.inAt >= there + 0.25 + goal.km / PACE)[0] as Visit | undefined;
    if (!home?.in) { this.moving = false; return; }
    const from = home.in;
    const night = Math.floor(home.inAt / 24) > Math.floor(this.now / 24);
    let ran = false;
    await play.act(async (s) => {
      ran = true;
      this.fade(true, `${goal.km} km down the line to ${goal.en}. You arrive at ${clock(there)}${night ? ', wait at the station until the next day' : ''} and take ${from.no} ${from.en} home.`, `${goal.hi}, ${goal.km} किमी। ${clock(there)} बजे पहुँचे${night ? ', रात स्टेशन पर बीती' : ''}, फिर ${from.no} ${from.hi} से वापसी।`);
      await s.wait(3.2);
      this.stand();
      const fare = Math.min(play.money, goal.fare);
      if (fare) play.pay(fare);
      this.spend();
      const at = home.inAt - 0.4;
      play.skip(at - this.now);
      d.settle(at);
      const back = d.bring(home, 760);
      this.sync();
      const rake = back && this.rakes.get(back);
      const unit = rake?.units.filter((u) => u.car.seats)[1];
      if (!back || !rake || !unit) { this.land(); return; }
      this.sit(back, unit, 1);
      this.saved.rides++;
      await s.wait(0.5);
      this.fade(false);
      play.say(`Back from ${goal.en} on ${from.no}. It is ${clock(at)}; the return ticket was ₹${fare}.`, `${goal.hi} से ${from.no} में वापसी। समय ${clock(at)}, टिकट ₹${fare}।`);
    });
    this.moving = false;
    if (ran && !this.train) this.fade(false);
  }
  /** Sets the player down on platform 1, whatever happened. */
  land(): void {
    const { play, station } = this;
    this.stand();
    const [x0, x1] = station.edges(0, 24);
    Object.assign(play.me, { x: (x0 + x1) / 2, z: 24, y: station.top(24), v: 0 });
    this.fade(false);
  }

  update(dt: number): void {
    const { play, train, cabin } = this;
    if ((this.wait -= dt) < 0) { this.wait = 0.15; this.seek(); }
    if (!train || !cabin) return;
    if (this.seat) Object.assign(this.seat, train.phase === 'at' ? { en: 'Get off', hi: 'उतरिए' } : train.phase === 'coming' ? { en: 'Arriving at Godda, stay seated', hi: 'गोड्डा आ रहा है, बैठे रहिए' } : { en: 'What next?', hi: 'आगे क्या?' });
    if (play.me.carrier !== this.seat && !play.busy) { this.stand(); return; }
    if (!this.d.trains.includes(train)) { if (!play.busy) this.land(); return; }
    cabin.update(dt);
    this.follow();
    if (play.busy) { if (train.phase === 'leaving' && train.s - train.len < 260) dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyQ' })); return; }
    if (train.phase === 'leaving') {
      if (!this.checked && train.odo > 420) void this.inspect();
      else if (train.s - cabin.unit.off < BEYOND + 60) void this.away();
    }
    if (train.phase !== 'at') return;
    if (!train.visit.out && this.now > train.visit.outAt - 0.06) void this.alight('This train goes empty to the yard. Please get off.');
    if (this.checked && train.since > 1 && !this.hush) { this.hush = 1; play.say('This is Godda. Press E to get off.', 'गोड्डा आ गया। E दबाकर उतरिए।'); }
  }
}
