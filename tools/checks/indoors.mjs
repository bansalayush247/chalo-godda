const RIGHT = ['17 May 1983', 'Santhal Pargana', '8 April 2021', 'GODA', '1999', '6 July 2022', '1954', 'Ranchi', '32 km', '73 km', '15 November 2000'];

/** Opens every named public building once and measures its room; runs inside the page. */
const tour = () => {
  const { game, world } = window.godda;
  const skip = new Set(['shop', 'food', 'fuel', 'station']);
  const seen = new Set();
  const out = { places: 0, rooms: 0, none: [], thin: [], shut: [], types: {}, ms: 0, worst: 0, most: 0, crowd: 0, meshes: 0, all: [] };
  for (const p of world.raw.places) {
    if (p.building < 0 || skip.has(p.cat) || seen.has(p.building)) continue;
    seen.add(p.building);
    out.places++;
    const b = world.buildings[p.building];
    const had = game.rooms.live.get(b.index);
    if (had) { had.free(); game.rooms.live.delete(b.index); }
    const t0 = performance.now();
    const room = game.rooms.open(b);
    const ms = performance.now() - t0;
    if (!room) { if (game.rooms.typeOf(b)) out.none.push(p.name); else out.places--; continue; }
    for (let i = 0; i < 9; i++) room.update(0.016, 5);
    const folk = new Set(room.people.map((h) => h.object));
    let [tris, meshes] = [0, 0];
    const count = (o) => { if (folk.has(o)) return; if (o.isMesh) { meshes++; tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; } o.children.forEach(count); };
    count(room.group);
    out.rooms++;
    out.types[room.plan.type] = (out.types[room.plan.type] ?? 0) + 1;
    if (tris < 900 || !room.people.length) out.thin.push(`${p.name} ${Math.round(tris)} ${room.people.length}`);
    out.ms += ms;
    out.worst = Math.max(out.worst, ms);
    out.most = Math.max(out.most, tris);
    out.crowd = Math.max(out.crowd, room.people.length);
    out.meshes = Math.max(out.meshes, meshes);
    out.all.push(b.index);
    const { plan } = room;
    let shut = false;
    for (let z = 1.5; z > -1.3; z -= 0.1) { const [x, y] = room.world(plan.door, z); const s = world.push(x, y, 0.3, z > 0.3 ? world.level(x, y, plan.y + 0.3) : plan.y); shut ||= Math.hypot(s.x - x, s.z - y) > 0.06; }
    if (shut) out.shut.push(`${p.name} ${b.index}`);
    room.free();
    game.rooms.live.delete(b.index);
  }
  return out;
};

/** Walks from the street through the door and on to each use of a room, by the shortest free way; runs inside the page. */
const stroll = (indexes) => {
  const { game, world } = window.godda;
  const out = { rooms: 0, uses: 0, bad: [] };
  for (const index of indexes) {
    const b = world.buildings[index];
    const had = game.rooms.live.get(index);
    if (had) { had.free(); game.rooms.live.delete(index); }
    const old = new Set(game.uses);
    const room = game.rooms.open(b);
    const { plan } = room;
    const name = `${plan.type} ${index}`;
    out.rooms++;
    const step = (from, x, z) => {
      const [wx, wz] = room.world(x, z);
      const n = Math.max(1, Math.ceil(Math.hypot(wx - from.x, wz - from.z) / 0.05));
      const [dx, dz] = [(wx - from.x) / n, (wz - from.z) / n];
      let at = from;
      for (let i = 0; i < n; i++) at = world.walk(at.x, at.y, at.z, dx, dz, 0.3);
      return at;
    };
    const gap = (at, x, z) => { const [wx, wz] = room.world(x, z); return Math.hypot(at.x - wx, at.z - wz); };
    for (let i = 0; i < 9; i++) room.update(0.016, 5);
    const [sx, sz] = room.world(plan.door, 0.15);
    const inside = step({ x: sx, y: plan.y, z: sz }, plan.door, -1);
    if (gap(inside, plan.door, -1) > 0.1) out.bad.push(`${name} door`);
    const C = 0.15;
    const [nx, nz] = [Math.floor(plan.w / C), Math.floor(plan.d / C)];
    const mid = (k) => [-plan.w / 2 + ((k % nx) + 0.5) * (plan.w / nx), -((Math.floor(k / nx) + 0.5) * plan.d) / nz];
    const free = Array.from({ length: nx * nz }, (_, k) => { const [x, z] = room.world(...mid(k)); const s = world.push(x, z, 0.3, plan.y); return Math.hypot(s.x - x, s.z - z) < 0.01; });
    const near = (x, z, ok) => { let [best, bd] = [-1, 0.45]; for (let k = 0; k < free.length; k++) { if (!ok(k)) continue; const [a, c] = mid(k); const d = Math.hypot(a - x, c - z); if (d < bd) [best, bd] = [k, d]; } return best; };
    const from = new Int32Array(nx * nz).fill(-1);
    const start = near(plan.door, -1, (k) => free[k]);
    const line = [start];
    if (start >= 0) from[start] = start;
    for (let i = 0; i < line.length && start >= 0; i++) { const k = line[i]; for (const m of [k % nx ? k - 1 : -1, k % nx < nx - 1 ? k + 1 : -1, k - nx, k + nx]) if (m >= 0 && m < free.length && free[m] && from[m] < 0) { from[m] = k; line.push(m); } }
    for (const u of [...game.uses].filter((q) => !old.has(q))) {
      out.uses++;
      const [ux, uz] = room.local(u.x, u.z);
      const end = start < 0 ? -1 : near(ux, uz, (k) => from[k] >= 0);
      if (end < 0) { out.bad.push(`${name} ${u.en}: no way`); continue; }
      const way = [];
      for (let k = end; k !== start; k = from[k]) way.unshift(k);
      let at = step(inside, ...mid(start));
      for (const k of way) at = step(at, ...mid(k));
      if (gap(at, ux, uz) > 0.5) out.bad.push(`${name} ${u.en}: ${gap(at, ux, uz).toFixed(2)} m short`);
    }
    room.free();
    game.rooms.live.delete(index);
  }
  return out;
};

export default async ({ page, expect, shot, enter }) => {
  const at = (fn, arg) => page.evaluate(fn, arg);
  const until = (fn, ms = 12000, arg = null) => page.waitForFunction(fn, arg, { timeout: ms }).then(() => true, () => false);
  const set = (o) => at((q) => Object.assign(window.godda.game.save, q), o);
  const ours = (type) => at((t) => { const { game, world } = window.godda; const p = world.raw.places.find((q) => q.building >= 0 && game.rooms.typeOf(world.buildings[q.building]) === t && game.rooms.plan(world.buildings[q.building])); return p ? p.building : -1; }, type);
  /** Stands at a use of the room the player is in, and starts it with E. */
  const press = async (en) => {
    const there = await at((name) => { const { game } = window.godda; const room = game.rooms.live.get(window.inRoom); const u = [...game.uses].find((q) => q.en === name && room.inside(q.x, q.z, 0.2)); if (u) Object.assign(game.me, { x: u.x, z: u.z }); return Boolean(u); }, en);
    if (!there) return false;
    await page.waitForTimeout(120);
    await page.keyboard.press('KeyE');
    return true;
  };
  const visit = async (index) => { await at((i) => { window.inRoom = i; }, index); await enter(index); await until((i) => window.godda.game.me.room?.plan.b.index === i, 4000, index); };
  const choose = async (n) => { const ok = await until(() => !document.getElementById('menu').hidden); await page.keyboard.press(`Digit${n}`); return ok; };
  const done = async (hurry = true) => { await until(() => window.godda.game.acting, 3000); if (hurry) await page.keyboard.press('KeyG'); return until(() => !window.godda.game.busy, 20000); };
  const bank = () => at(() => ({ cash: window.godda.game.save.money, bal: window.godda.game.save.more.bank.bal }));

  await set({ hour: 11, money: 1000, energy: 60 });
  const all = await at(tour);
  expect(all.places > 110 && all.none.length < 2, `${all.rooms} of ${all.places} public buildings open a room ${all.none.slice(0, 6).join(', ')}`);
  expect(!all.thin.length, `every room has furniture and people ${all.thin.slice(0, 6).join(', ')}`);
  expect(all.shut.length < all.rooms * 0.02, `the door zone is free in ${all.rooms - all.shut.length} rooms ${all.shut.slice(0, 6).join(', ')}`);
  expect(Object.keys(all.types).length >= 15, `types: ${Object.entries(all.types).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  expect(all.ms / all.rooms < 20, `a room takes ${(all.ms / all.rooms).toFixed(1)} ms on average (longest ${all.worst.toFixed(0)}), at most ${Math.round(all.most)} triangles of its own, ${all.meshes} meshes, ${all.crowd} people`);
  const sample = all.all.filter((_, i) => i % Math.max(1, Math.floor(all.all.length / 48)) === 0);
  const ways = await at(stroll, sample);
  expect(ways.rooms >= 40 && !ways.bad.length, `in ${ways.rooms} rooms the door and the way to all ${ways.uses} uses are free ${ways.bad.slice(0, 6).join(', ')}`);

  await visit(await ours('bank'));
  await press('Bank counter');
  await choose(2);
  await done();
  let b = await bank();
  expect(b.cash === 500 && Math.round(b.bal) === 500, `deposit 500: cash ${b.cash}, book ${b.bal}`);
  await press('Bank counter');
  await choose(4);
  await done();
  b = await bank();
  expect(b.cash === 600 && Math.round(b.bal) === 400, `withdraw 100: cash ${b.cash}, book ${b.bal}`);
  await shot('bank', 0.2);
  await page.reload();
  await page.waitForFunction(() => window.godda, null, { timeout: 60000 });
  await page.click('#play');
  await page.waitForTimeout(300);
  b = await bank();
  expect(b.cash === 600 && Math.round(b.bal) === 400, `after a reload: cash ${b.cash}, book ${b.bal}`);

  await visit(await ours('police'));
  await press('Report a lost vehicle');
  await choose(1);
  await done();
  const back = await at(() => { const { game, world } = window.godda; const p = game.rooms.plan(world.buildings[window.inRoom]); return Math.min(...game.vehicles.filter((v) => v.kind === 'toto' && !v.ai).map((v) => Math.hypot(v.x - p.x, v.z - p.z))); });
  expect(back < 60, `the police bring the toto to ${Math.round(back)} m from their door`);

  await set({ hour: 12, money: 1000 });
  await visit(await ours('post'));
  await press('Buy and send a postcard');
  await choose(1);
  await done();

  const home = await at(() => [...window.godda.game.rooms.force].find(([, t]) => t === 'home')?.[0] ?? -1);
  await until(() => window.godda.game.bag.some((q) => q.id === 'grey-shawl'), 6000);
  await visit(home);
  await set({ hour: 21, energy: 30 });
  const day = await at(() => window.godda.game.save.day);
  await press('Bed');
  await choose(1);
  await done();
  const woke = await at(() => { const { hour, day: d, energy } = window.godda.game.save; return { hour, d, energy }; });
  expect(woke.d === day + 1 && Math.abs(woke.hour - 6.5) < 0.4 && woke.energy > 97, `sleep ends at ${woke.hour.toFixed(1)} on the next day with energy ${Math.round(woke.energy)}`);
  const worn = await at(() => [...window.godda.game.worn]);
  await press('Wardrobe');
  await choose(1);
  await done();
  const now = await at(() => [...window.godda.game.worn]);
  expect(now.length === worn.length + 1, `the wardrobe changes clothes: ${now.join(', ')}`);
  await shot('home', 0.2);

  await set({ hour: 10 });
  await press('Read the letter');
  await done();
  expect(await at(() => window.godda.game.bag.some((q) => q.id === 'letter-ranchi')), 'the reply to a postcard waits at home the next day');

  await visit(await ours('temple'));
  await set({ hour: 18.4, energy: 40 });
  const prayed = await press('Pray');
  await until(() => window.godda.game.acting, 3000);
  await shot('aarti', 4);
  expect(prayed && (await done()) && (await at(() => window.godda.game.save.energy > 42 && window.godda.game.me.human && !window.godda.game.busy)), 'the evening aarti runs to its end and prasad gives energy');

  await visit(await ours('school'));
  await set({ hour: 10 });
  const cash = await at(() => window.godda.game.save.money);
  const goods = await at(() => window.godda.game.bag.reduce((n, q) => n + q.n, 0));
  const lesson = await at(() => { const { game } = window.godda; const room = game.rooms.live.get(window.inRoom); return [...game.uses].find((q) => /3 questions/.test(q.en) && room.inside(q.x, q.z, 0.2))?.en ?? ''; });
  await press(lesson);
  let asked = 0;
  for (; asked < 3; asked++) {
    if (!(await until(() => !document.getElementById('menu').hidden))) break;
    const n = await at((right) => { const rows = [...document.querySelectorAll('#menu li small')].map((e) => e.textContent); const q = document.querySelector('#menu h2 small').textContent; return 1 + Math.max(0, rows.findIndex((r) => right.includes(r) && !(r === '8 April 2021' && !/station/.test(q)) && !(r === '17 May 1983' && !/district formed/.test(q)) && !(r === '15 November 2000' && !/state/.test(q)) && !(r === '6 July 2022' && !/Collectorate/.test(q)) && !(r === '1954' && !/College/.test(q)) && !(r === '1999' && !/tower/.test(q)) && !(r === 'Ranchi' && !/capital/.test(q)) && !(r === '32 km' && !/Hansdiha/.test(q)) && !(r === '73 km' && !/Dumka/.test(q)))); }, RIGHT);
    await page.waitForTimeout(80);
    await page.keyboard.press(`Digit${n}`);
    await page.waitForTimeout(150);
    await page.keyboard.press('KeyG');
  }
  const quiet = await until(() => !window.godda.game.busy, 20000);
  const prize = await at(([m, g]) => window.godda.game.save.money > m || window.godda.game.bag.reduce((n, q) => n + q.n, 0) > g, [cash, goods]);
  expect(asked === 3 && quiet && prize, `the quiz asks ${asked} questions and gives a prize`);
};
