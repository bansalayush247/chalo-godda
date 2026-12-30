export default async ({ page, expect, shot, go, enter }) => {
  const at = (fn, arg) => page.evaluate(fn, arg);
  const until = (fn, ms = 9000, arg = null) => page.waitForFunction(fn, arg, { timeout: ms, polling: 60 }).then(() => true, () => false);
  const rush = (n) => at((v) => { window.goddaTrains.rush = v; }, n);
  const stand = () => at(() => { const { game } = window.godda; const g = window.goddaTrains; const { station: st } = g; Object.assign(game.me, { x: st.edges(0, 40)[0] + 5, z: 40, y: st.top(40), h: 5.6, v: 0 }); game.cam.yaw = 5.6; });

  await go(-2168, -20, 4.7, 9.1);
  const path = await at(() => {
    const { world } = window.godda;
    const { station: st } = window.goddaTrains;
    const n = world.nearest(-2165, -20, 80);
    const [e] = st.exits;
    const [x0, x1] = st.edges(0, 20);
    let p = { x: n.x, z: n.z, y: world.ground(n.x, n.z) };
    const from = [Math.round(p.x), Math.round(p.z)];
    for (const [x, z] of [[-2164, -20], [-2164, 17], [e.x + 3, 20], [x1 - 2, 20], [x0 + 2.4, 20]]) for (let i = 0; i < 900; i++) {
      const [dx, dz] = [x - p.x, z - p.z];
      const d = Math.hypot(dx, dz);
      if (d < 0.2) break;
      const s = Math.min(0.12, d);
      p = world.walk(p.x, p.y, p.z, (dx / d) * s, (dz / d) * s, 0.34);
    }
    return { from, left: Math.hypot(p.x - x0 - 2.4, p.z - 20), up: p.y - st.top(20), rise: p.y - world.ground(e.x + 3, 20) };
  });
  const over = await at(() => {
    const { world } = window.godda;
    const { station: st } = window.goddaTrains;
    const [a, b] = [st.edges(0, -74), st.edges(1, -74)];
    const [e, w] = [a[0] + (a[1] - a[0]) * 0.62, (b[0] + b[1]) / 2];
    let p = { x: e, z: -66, y: st.top(-66) };
    let high = -1e9;
    const way = [[e, -74], [e, -91.6], [w, -91.6], [w, -74], [w, -64]];
    for (const [x, z] of way) for (let i = 0; i < 500; i++) {
      const [dx, dz] = [x - p.x, z - p.z];
      const d = Math.hypot(dx, dz);
      if (d < 0.2) break;
      const s = Math.min(0.12, d);
      p = world.walk(p.x, p.y, p.z, (dx / d) * s, (dz / d) * s, 0.34);
      high = Math.max(high, p.y);
    }
    return { gap: Math.hypot(p.x - w, p.z + 64), up: p.y - st.top(-64), high: high - st.top(-92) };
  });
  expect(over.gap < 0.6 && Math.abs(over.up) < 0.15 && over.high > 5, `the footbridge can be walked from platform 1 to the island, ${over.high.toFixed(1)} m above the platforms`);
  expect(path.left < 0.5 && Math.abs(path.up) < 0.1 && path.rise > 0.7, `the player walks from the street at ${path.from} up to platform 1, ${path.rise.toFixed(2)} m above the ground`);

  await stand();
  await rush(24);
  const came = await until(() => { const g = window.goddaTrains; return g.d.trains.some((t) => t.phase === 'at' && t.odo > 1500); }, 16000);
  await rush(1);
  const stop = await at(() => { const { d, rakes } = window.goddaTrains; const t = d.trains.find((q) => q.phase === 'at' && q.odo > 1500); if (!t) return null; const r = rakes.get(t); const [a, b] = [r.units[0], r.units[r.units.length - 1]]; return { no: (t.visit.in ?? t.visit.out).no, back: (t.visit.out ?? t.visit.in).no, face: t.face + 1, v: t.v, off: Math.abs(t.s - d.goal(t)), mid: (a.z + b.z) / 2, cars: r.units.length, len: t.len }; });
  expect(came && stop && stop.v === 0 && stop.off < 0.05 && Math.abs(stop.mid + 48) < 6, `${stop?.no} came in by itself and stopped at platform ${stop?.face}: ${stop?.cars} vehicles, ${Math.round(stop?.len)} m, ${(stop?.off * 100).toFixed(1)} cm from its mark`);
  const told = await until((nos) => nos.some((no) => window.goddaTrains.sound.last.includes(no)) && [...document.querySelectorAll('#hud *')].some((e) => e.childElementCount === 0 && e.textContent.includes(window.goddaTrains.sound.last.slice(24, 60))), 9000, [stop?.no, stop?.back]);
  expect(told, `the arrival is announced on screen in words: ${await at(() => window.goddaTrains.sound.last)}`);
  await shot('arrived', 0.5);

  const solid = await at(() => {
    const { world } = window.godda;
    const { d, rakes, station: st } = window.goddaTrains;
    const t = d.trains.find((q) => q.phase === 'at');
    const r = rakes.get(t);
    const { east } = st.side[t.face];
    const u = r.units.find((q) => q.car.seats);
    const s = r.point(u, east * 3, 0.84, 2);
    let p = { x: s.x, y: st.top(s.z), z: s.z };
    for (let i = 0; i < 80; i++) { const c = r.point(u, 0, 0, 2); const l = Math.hypot(c.x - p.x, c.z - p.z) || 1; p = world.walk(p.x, p.y, p.z, ((c.x - p.x) / l) * 0.08, ((c.z - p.z) / l) * 0.08, 0.34); }
    return Math.abs((p.x - u.x) * Math.cos(u.h) + (p.z - u.z) * Math.sin(u.h));
  });
  expect(solid > 1.55, `a standing coach is solid: the player gets no closer than ${solid.toFixed(2)} m to its middle`);

  const day = await at(() => {
    const { d, tracks } = window.goddaTrains;
    const { game } = window.godda;
    const now = game.day * 24 + game.hour;
    const [a, b] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];
    let [least, worst, stops, starts, checks] = [1e9, '', 0, 0, 0];
    const was = new Map();
    for (let i = 0; i < 9000; i++) {
      d.update(0.2, now + (i * 0.2) / 150, -2214, 40);
      for (const t of d.trains) { if (was.get(t) !== t.phase) { if (t.phase === 'at') stops++; if (t.phase === 'leaving') starts++; } was.set(t, t.phase); }
      if (i % 3 || d.trains.length < 2) continue;
      for (let p = 0; p < d.trains.length; p++) for (let q = p + 1; q < d.trains.length; q++) {
        const [t, u] = [d.trains[p], d.trains[q]];
        checks++;
        for (let s = t.s; s >= t.s - t.len; s -= 9) {
          tracks.ways[t.face].at(s, a);
          for (let r = u.s; r >= u.s - u.len; r -= 9) { tracks.ways[u.face].at(r, b); const gap = Math.hypot(a.x - b.x, a.z - b.z); if (gap < least) { least = gap; worst = `${t.visit.id} ${t.phase} and ${u.visit.id} ${u.phase}`; } }
        }
      }
    }
    d.settle(now);
    return { hours: (9000 * 0.2) / 150, least, worst, stops, starts, checks };
  });
  expect(day.least > 3.4 && day.stops > 4 && day.starts > 4, `${day.hours} game hours: ${day.stops} arrivals, ${day.starts} departures, trains never closer than ${day.least.toFixed(1)} m between centres (${day.worst}), ${day.checks} looks`);

  const hall = await enter(25480, 0, -2);
  expect(hall?.type === 'station', `the station building opens as a booking hall ${JSON.stringify(hall)}`);
  await at(() => { window.godda.game.save.money = 200; });
  await shot('hall', 0.7);
  const counter = await at(() => { const { game } = window.godda; const u = [...game.uses].find((q) => /train ticket/.test(q.en)); if (!u) return false; Object.assign(game.me, { x: u.x, z: u.z }); return true; });
  expect(counter, 'a ticket counter is open');
  await page.waitForTimeout(250);
  await page.keyboard.press('KeyE');
  await page.waitForTimeout(400);
  for (let i = 0; i < 3; i++) { await page.keyboard.press('ArrowDown'); await page.waitForTimeout(60); }
  await page.keyboard.press('Enter');
  await shot('ticket', 1.8);
  const bought = await until(() => !window.godda.game.busy && window.goddaTrains.ride.ticket, 9000);
  const paid = await at(() => { const { game } = window.godda; return { left: game.save.money, to: window.goddaTrains.ride.ticket?.en, bag: game.bag.some((b) => b.id === 'railticket') }; });
  expect(bought && paid.left < 200 && paid.bag, `ticket to ${paid.to} bought: ₹200 became ₹${paid.left}, and it is in the bag`);

  await stand();
  await at(() => { window.godda.game.save.hour = 10; });
  await page.waitForTimeout(700);
  const door = await at(() => {
    const { game } = window.godda;
    const { d, rakes, station: st } = window.goddaTrains;
    const t = d.trains.find((q) => q.phase === 'at' && q.visit.out);
    if (!t) return null;
    const r = rakes.get(t);
    const { east } = st.side[t.face];
    const u = r.units.filter((q) => q.car.seats)[1];
    const q = r.doors().find((o) => o.unit === u);
    const p = r.point(u, east * 2.4, 0.84, q.ahead);
    const h = u.h - (east * Math.PI) / 2;
    Object.assign(game.me, { x: p.x, z: p.z, y: st.top(p.z), h, v: 0 });
    game.cam.yaw = h;
    return t.visit.out.no;
  });
  await page.waitForTimeout(400);
  await page.keyboard.press('KeyE');
  const aboard = await until(() => window.goddaTrains.ride.train && !window.godda.game.busy, 7000);
  expect(aboard && (await at(() => Boolean(window.godda.game.me.carrier))), `the player boards ${door} through an open door and sits down`);
  await shot('seat', 0.3);
  const start = await at(() => { const { game } = window.godda; const { ride } = window.goddaTrains; ride.train.visit.outAt = game.day * 24 + game.hour; return [game.me.x, game.me.z]; });
  await rush(14);
  expect(await until(() => window.goddaTrains.ride.train?.phase === 'leaving' && window.goddaTrains.ride.train.odo > 1100, 14000), 'the train leaves with the player');
  const ridden = await at(([x, z]) => Math.hypot(window.godda.game.me.x - x, window.godda.game.me.z - z), start);
  expect(ridden > 1000, `the player rode ${Math.round(ridden)} m through the town`);
  await rush(1);
  await shot('riding', 0.2);

  const cross = await at(() => { const { ride, yard } = window.goddaTrains; const t = ride.train; const { s } = yard.cross; t.s = s + 150 + t.len; window.goddaTrains.rush = 1; return yard.gate; });
  const shut = await until(() => { const { yard } = window.goddaTrains; return yard.gate > 0.95 && [...window.godda.game.stops].some((q) => q.on); }, 8000);
  const wall = await at(() => { const { world } = window.godda; const c = window.goddaTrains.yard.cross; let p = { x: c.x + c.ux * 11, z: c.z + c.uz * 11, y: world.ground(c.x + c.ux * 11, c.z + c.uz * 11) }; for (let i = 0; i < 90; i++) p = world.walk(p.x, p.y, p.z, -c.ux * 0.1, -c.uz * 0.1, 0.34); return Math.hypot(p.x - c.x, p.z - c.z); });
  await rush(6);
  const open = await until(() => window.goddaTrains.yard.gate < 0.05 && ![...window.godda.game.stops].some((q) => q.on && Math.hypot(q.x - window.goddaTrains.yard.cross.x, q.z - window.goddaTrains.yard.cross.z) < 12), 14000);
  expect(cross < 0.2 && shut && wall > 5.5 && open, `the crossing gate closes for the train (people stop ${wall.toFixed(1)} m from the track) and opens after it`);

  await rush(1);
  const clock = await at(() => { const { game } = window.godda; const t = window.goddaTrains.ride.train; if (t) t.s = t.len + 2400 - 120; return game.day * 24 + game.hour; });
  const back = await until(() => { const t = window.goddaTrains.ride.train; return t?.phase === 'coming' && !window.godda.game.busy; }, 12000);
  await shot('home', 0.2);
  await rush(12);
  const home = await until(() => window.goddaTrains.ride.train?.phase === 'at', 14000);
  await rush(1);
  await page.waitForTimeout(150);
  await page.keyboard.press('KeyE');
  const out = await until(() => !window.goddaTrains.ride.train && !window.godda.game.busy, 7000);
  const end = await at(() => { const { game } = window.godda; const { station: st } = window.goddaTrains; const { x, y, z } = game.me; return { x, y, z, on: [0, 1].some((p) => { const [a, b] = st.edges(p, z); return x > a && x < b; }) && Math.abs(y - st.top(z)) < 0.3, now: game.day * 24 + game.hour, free: !game.me.carrier && game.me.human.object.visible }; });
  expect(back && home && out && end.on && end.free && end.now > clock + 1, `back at Godda ${(end.now - clock).toFixed(1)} game hours later, standing on the platform at ${Math.round(end.x)}, ${Math.round(end.z)}`);
  await shot('back', 0.4);
};
