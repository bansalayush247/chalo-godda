const TYPES = ['kirana', 'sweets', 'chai', 'dhaba', 'diner', 'bakery', 'saree', 'clothes', 'tailor', 'shoes', 'jewel', 'barber', 'photo', 'mobile', 'medicine', 'hardware', 'books', 'cycle', 'electronics', 'utensils', 'furniture', 'mill', 'tyre', 'gift', 'mart', 'bikeshow', 'carshow', 'fuel'];

export default async ({ page, expect, shot, go, enter }) => {
  const at = (fn, arg) => page.evaluate(fn, arg);
  const until = (fn, ms = 9000, arg = null) => page.waitForFunction(fn, arg, { timeout: ms }).then(() => true, () => false);
  const bag = (id) => at((k) => window.godda.game.save.bag.find((b) => b.id === k)?.n ?? 0, id);
  const free = () => until(() => !window.godda.game.busy, 15000);

  const found = await at((types) => {
    const { game, world } = window.godda;
    const by = Object.fromEntries(types.map((t) => [t, []]));
    for (const b of world.buildings) { const t = game.rooms.typeOf(b); if (by[t] && game.rooms.plan(b)) by[t].push(b.index); }
    const plain = world.buildings.filter((b) => b.kind === 'shop' && b.place < 0);
    const named = world.raw.places.filter((p) => ['shop', 'food', 'fuel'].includes(p.cat) && world.buildings[p.building]);
    return { by, plain: plain.length, open: plain.filter((b) => game.rooms.typeOf(b)).length, named: named.length, shut: named.filter((p) => !game.rooms.typeOf(world.buildings[p.building]) || !game.rooms.plan(world.buildings[p.building])).map((p) => p.name) };
  }, TYPES);
  const have = TYPES.filter((t) => found.by[t].length);
  expect(have.length >= 18, `${have.length} kinds of shop stand in ${TYPES.reduce((n, t) => n + found.by[t].length, 0)} real buildings`);
  expect(found.open / found.plain > 0.5 && found.open / found.plain < 0.7, `${found.open} of ${found.plain} unnamed shops are open`);
  expect(found.named > 40 && !found.shut.length, `all ${found.named} named shops, eating places and fuel stations open ${found.shut.slice(0, 4)}`);

  const build = await at((by) => {
    const { game, world } = window.godda;
    const [ms, bad] = [[], []];
    let [walked, stuck, most] = [0, [], 0];
    for (const [type, all] of Object.entries(by)) for (const share of [0.1, 0.45, 0.8]) {
      const b = world.buildings[all[Math.floor(all.length * share)]];
      if (!b || game.rooms.live.has(b.index)) continue;
      const t = performance.now();
      const room = game.rooms.open(b);
      ms.push(performance.now() - t);
      let tri = 0;
      room.group.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh) tri += ((o.geometry.index ?? o.geometry.attributes.position).count / 3) * (o.count ?? 1); });
      if (!/show$/.test(type)) most = Math.max(most, tri);
      const limit = { bikeshow: 220000, carshow: 90000 }[type] ?? 25000;
      if (tri > limit) bad.push(`${type} ${Math.round(tri)}`);
      const { w, d, y } = room.plan;
      const [cx, cz] = room.world(0, -d / 2);
      const use = [...game.uses].filter((u) => Math.hypot(u.x - cx, u.z - cz) < Math.hypot(w, d) / 2 + 0.2)[0];
      if (!use) { stuck.push(`${type} ${b.index}: nothing to do`); continue; }
      walked++;
      const reach = (via) => {
        const [sx, sz] = room.world(0, 0.9);
        let p = { x: sx, z: sz, y };
        for (const [gx, gz] of [...via, [use.x, use.z]]) for (let n = 0; n < 160; n++) {
          const [dx, dz] = [gx - p.x, gz - p.z];
          const l = Math.hypot(dx, dz);
          if (l < 0.12) break;
          p = world.walk(p.x, p.y, p.z, (dx / l) * 0.08, (dz / l) * 0.08, 0.3);
        }
        return Math.hypot(use.x - p.x, use.z - p.z) < Math.min(use.r, 1.2);
      };
      if (![[], [room.world(0, -0.6)], [room.world(-w * 0.25, -0.6)], [room.world(w * 0.25, -0.6)]].some(reach)) stuck.push(`${type} ${b.index} (${w.toFixed(1)} x ${d.toFixed(1)})`);
    }
    return { n: ms.length, mean: ms.reduce((a, b) => a + b, 0) / ms.length, worst: Math.max(...ms), most, bad, walked, stuck };
  }, found.by);
  expect(build.mean < 15, `a room is built in ${build.mean.toFixed(1)} ms on average, ${build.worst.toFixed(1)} at most (${build.n} rooms)`);
  expect(!build.bad.length, `from the street no room has more than 25000 triangles, showrooms aside; the largest has ${Math.round(build.most)} ${build.bad}`);
  expect(build.walked >= 40 && !build.stuck.length, `the way from the door to the counter is free in ${build.walked - build.stuck.length} of ${build.walked} shops ${build.stuck.slice(0, 6)}`);

  const doors = await at((types) => {
    const { game, world } = window.godda;
    const mine = (b) => types.includes(game.rooms.typeOf(b)) && game.rooms.plan(b) && !game.rooms.live.has(b.index);
    const all = [...world.raw.places.filter((p) => p.building >= 0).map((p) => world.buildings[p.building]), ...world.buildings.filter((b) => b.kind === 'shop' && b.place < 0 && b.index % 11 === 0)].filter(mine);
    const bad = [];
    for (const b of all) {
      if (game.rooms.live.has(b.index)) continue;
      const room = game.rooms.open(b);
      const { door, type, w, d, y } = room.plan;
      const [x, z] = room.world(door, 0.4);
      const [ux, uz] = [room.world(door, -0.6)[0] - x, room.world(door, -0.6)[1] - z];
      let p = { x, z, y };
      for (let i = 0; i < 40 && room.local(p.x, p.z)[1] > -0.9; i++) p = world.walk(p.x, p.y, p.z, ux * 0.06, uz * 0.06, 0.34);
      if (room.local(p.x, p.z)[1] > -0.85) bad.push(`${type} ${b.index} (${w.toFixed(1)} x ${d.toFixed(1)})`);
      room.free();
      game.rooms.live.delete(b.index);
    }
    return { n: all.length, bad };
  }, TYPES);
  expect(doors.n > 200 && !doors.bad.length, `nothing blocks the space right behind ${doors.n} doors ${doors.bad.length} ${doors.bad.slice(0, 8)}`);

  const stalls = await at(() => {
    const { game, world } = window.godda;
    const all = game.features.find((f) => f.stalls)?.stalls ?? [];
    const near = (s) => { const n = world.nearest(s.x, s.z, 30); return n ? n.dist - n.road.w / 2 : 99; };
    return { n: all.length, kinds: new Set(all.map((s) => s.kind)).size, bad: all.filter((s) => near(s) < 0.5 || world.buildingAt(s.x, s.z)).map((s) => `${s.kind} ${s.at}`) };
  });
  expect(stalls.n >= 25 && stalls.kinds >= 8 && !stalls.bad.length, `${stalls.n} stalls of ${stalls.kinds} kinds stand clear of roads and buildings ${stalls.bad.slice(0, 4)}`);

  const rows = await at(() => {
    const { game, world } = window.godda;
    const all = game.features.find((f) => f.pumps)?.pumps ?? [];
    const bad = all.filter((p) => [-1.8, 0, 1.8].some((a) => [-0.5, 0.5].some((o) => {
      const [x, z] = [p.x + Math.sin(p.h) * a + Math.cos(p.h) * o, p.z - Math.cos(p.h) * a + Math.sin(p.h) * o];
      const n = world.nearest(x, z, 20);
      return world.buildingAt(x, z) || (n && n.dist < n.road.w / 2);
    })));
    const far = all.map((p) => Math.min(...world.raw.places.filter((q) => q.cat === 'fuel').map((q) => Math.hypot(q.x - p.x, q.z - p.z))));
    return { n: all.length, bad: bad.map((p) => p.name), far: Math.round(Math.max(...far)) };
  });
  expect(rows.n > 0 && !rows.bad.length, `${rows.n} rows of pumps stand outside every building and off the road, at most ${rows.far} m from their station ${rows.bad}`);

  await at(() => { const { game } = window.godda; game.save.money = 200000; game.save.energy = 40; game.save.hour = 11; });
  /** The number key for a line of the open menu, or 0. */
  const line = (name) => at((n) => [...document.querySelectorAll('#menu li small')].findIndex((e) => e.textContent.startsWith(n)) + 1, name);
  /** Buys one good with the keyboard, in the first shop of that kind that has it. Gives whether the scene still ran after 2 s, and the sum paid. */
  const buy = async (type, nth, name, after, file) => {
    let digit = 0;
    for (let k = 0; !digit && k < 6; k++) {
      await enter(found.by[type][(nth + k) % found.by[type].length], 0, -0.8);
      await at(() => {
        const { game } = window.godda;
        const { plan } = [...game.rooms.live.values()].sort((a, b) => Math.hypot(a.plan.x - game.me.x, a.plan.z - game.me.z) - Math.hypot(b.plan.x - game.me.x, b.plan.z - game.me.z))[0];
        const [cx, cz] = [plan.x - Math.sin(plan.ry) * plan.d * 0.5, plan.z - Math.cos(plan.ry) * plan.d * 0.5];
        const u = [...game.uses].sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz))[0];
        Object.assign(game.me, { x: u.x, z: u.z });
        game.save.hour = 11;
      });
      await page.waitForTimeout(120);
      await page.keyboard.press('KeyE');
      await until(() => window.godda.game.list.open, 2000);
      digit = await line(name);
      if (!digit) await page.keyboard.press('KeyQ');
    }
    const money = await at(() => window.godda.game.save.money);
    await page.keyboard.press(`Digit${digit}`);
    if (after) { await page.waitForTimeout(120); await page.keyboard.press(`Digit${after}`); }
    await page.waitForTimeout(file ? 1500 : 2050);
    if (file) await shot(file, 0.55);
    const acting = await at(() => window.godda.game.busy && !window.godda.game.list.open);
    await page.keyboard.press('ShiftLeft');
    await until(() => !window.godda.game.busy || window.godda.game.list.open, 9000);
    return { acting, paid: money - (await at(() => window.godda.game.save.money)) };
  };
  const rice = await buy('kirana', 3, 'Rice', 0, 'kirana');
  const got = await at(() => window.godda.game.save.bag.map((b) => b.id));
  expect(rice.acting && rice.paid === 260 && got.includes('s.rice'), `groceries: a scene of over 2 s, ₹${rice.paid} paid, rice in the bag`);
  const phone = await buy('mobile', 5, 'Keypad phone', 0, 'phone');
  expect(phone.acting && phone.paid === 1450 && (await bag('s.phone1')) === 1, `a phone out of its box: ₹${phone.paid} paid`);
  const sweet = await buy('sweets', 4, 'Jalebi', 2, 'sweets');
  expect(sweet.acting && sweet.paid === 40 && (await bag('s.jalebi')) === 1, `jalebi lifted from the pan and packed: ₹${sweet.paid} paid`);
  const look = await at(() => ({ ...window.godda.game.me.human.look }));
  const coat = await buy('clothes', 6, 'Jacket', 0, 'clothes');
  const asked = await until(() => window.godda.game.list.open, 2000);
  await page.keyboard.press('Digit1');
  await free();
  const dressed = await at(() => ({ ...window.godda.game.me.human.look }));
  expect(coat.acting && asked && (await bag('s.jacket')) === 1 && dressed.over === 'jacket' && look.over !== 'jacket', `a jacket is bought (₹${coat.paid}) and put on at once: over ${look.over} to ${dressed.over}`);
  const hungry = await at(() => window.godda.game.save.energy);
  const meal = await buy('dhaba', 3, 'Plain thali', 0, 'dhaba');
  await free();
  const fed = await at(() => window.godda.game.save.energy);
  expect(meal.acting && fed > hungry + 10, `a meal at a table raises energy from ${Math.round(hungry)} to ${Math.round(fed)}`);

  await page.keyboard.press('KeyB');
  await until(() => window.godda.game.list.open, 2000);
  await shot('bag', 0.1);
  await page.keyboard.press(`Digit${await line('Jalebi')}`);
  await page.waitForTimeout(120);
  await page.keyboard.press('Digit1');
  await page.waitForTimeout(150);
  await page.keyboard.press('ShiftLeft');
  await free();
  expect((await bag('s.jalebi')) === 0 && (await at(() => window.godda.game.save.energy)) > fed, 'jalebi is eaten out of the bag and gives energy');

  const cap = await at(() => { const { game } = window.godda; const [id, thing] = [...game.goods].find(([key, g]) => key.startsWith('s.') && g.look && !('over' in g.look) && !game.worn.includes(key)); game.give(id, 2); game.wear(id); return { id, en: thing.en, look: { ...game.me.human.look } }; });
  const from = async (name, does) => {
    await page.keyboard.press('KeyB');
    await until(() => window.godda.game.list.open, 2000);
    await page.keyboard.press(`Digit${await line(name)}`);
    await page.waitForTimeout(120);
    await page.keyboard.press(`Digit${await line(does)}`);
    const held = await until(() => window.godda.game.acting && window.godda.game.me.human.held.some(Boolean), 2000);
    await free();
    return held && await at(() => !window.godda.game.me.human.held.some(Boolean));
  };
  const seen = [await from(cap.en, 'Look at it'), await bag(cap.id)];
  expect(seen[0] && seen[1] === 2, 'a thing from the bag is held up, turned round and put back');
  const first = [await from(cap.en, 'Give one away'), await bag(cap.id), await at((id) => window.godda.game.worn.includes(id), cap.id)];
  const second = [await from(cap.en, 'Give one away'), await bag(cap.id), await at((id) => window.godda.game.worn.includes(id), cap.id)];
  const bare = await at(() => ({ ...window.godda.game.me.human.look }));
  expect(first[0] && first[1] === 1 && first[2] && second[0] && second[1] === 0 && !second[2] && Object.keys(bare).some((k) => bare[k] !== cap.look[k]) && bare.over === 'jacket', `two of "${cap.en}" are given away one by one; the last one is no longer worn, the jacket stays on`);

  const cars = await at(() => window.godda.game.vehicles.filter((v) => !v.ai).length);
  const bike = await buy('bikeshow', 2, '100 cc commuter', 2, 'showroom');
  await free();
  const mine = await at(() => { const { game, world } = window.godda; const [o] = game.save.more['shops.wheels']?.own?.slice(-1) ?? []; const v = game.vehicles.filter((q) => !q.ai).pop(); return { n: game.vehicles.filter((q) => !q.ai).length, kind: v.kind, x: v.x, z: v.z, own: o?.m, inside: Boolean(world.buildingAt(v.x, v.z)), road: world.nearest(v.x, v.z, 40)?.dist }; });
  expect(bike.acting && bike.paid > 50000 && mine.n === cars + 1 && mine.kind === 'bike' && !mine.inside && mine.road < 12, `a motorcycle for ₹${bike.paid} stands on the street, ${mine.road?.toFixed(1)} m from its middle`);
  await go(mine.x + 1.2, mine.z, 0, 11);
  await page.waitForTimeout(150);
  await page.keyboard.press('KeyE');
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(1500);
  await page.keyboard.up('KeyW');
  const driven = await at(() => ({ riding: window.godda.game.me.ride?.kind, v: window.godda.game.me.v }));
  expect(driven.riding === 'bike' && driven.v > 2, `it can be driven: ${driven.v.toFixed(1)} m/s`);

  const pump = await at(() => {
    const { game, world } = window.godda;
    const u = [...game.uses].filter((q) => q.riding && q.en === 'Fill up');
    const p = u[Math.min(5, u.length - 1)];
    const own = game.save.more['shops.wheels'].own.slice(-1)[0];
    Object.assign(game.me.ride, { x: p.x + 2.2, z: p.z + 1.2, v: 0 });
    own.fuel = 30;
    return { n: u.length, real: world.raw.places.filter((q) => q.cat === 'fuel').length };
  });
  await page.waitForTimeout(900);
  const purse = await at(() => window.godda.game.save.money);
  await page.keyboard.press('KeyE');
  await until(() => window.godda.game.list.open, 3000);
  await page.keyboard.press('Digit3');
  await shot('refuel', 2.2);
  const pumping = await at(() => window.godda.game.busy);
  await page.keyboard.press('ShiftLeft');
  await free();
  const tank = await at(() => ({ fuel: window.godda.game.save.more['shops.wheels'].own.slice(-1)[0].fuel, money: window.godda.game.save.money }));
  expect(pump.n === pump.real && pumping && tank.fuel > 45 && purse - tank.money === 100, `refuelling at one of ${pump.n} real stations: 30 to ${Math.round(tank.fuel)} percent for ₹${purse - tank.money}`);
  const parked = await at(() => { const { game } = window.godda; const r = game.me.ride; r.v = 0; return { x: r.x, z: r.z }; });
  await page.waitForTimeout(500);

  await page.reload();
  await page.waitForFunction(() => window.godda, null, { timeout: 30000 });
  await page.click('#play');
  await page.waitForTimeout(700);
  const back = await at(([x, z]) => { const { game } = window.godda; const v = game.vehicles.filter((q) => !q.ai && q.kind === 'bike').sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; return { bag: game.save.bag.map((b) => b.id), worn: game.save.worn, over: game.me.human.look.over, gap: Math.hypot(v.x - x, v.z - z), fuel: game.save.more['shops.wheels'].own[0]?.fuel }; }, [parked.x, parked.z]);
  expect(['s.rice', 's.phone1', 's.jacket'].every((id) => back.bag.includes(id)) && back.over === 'jacket', `after a reload the bag still holds ${back.bag.length} kinds of things and the jacket is on`);
  expect(back.gap < 12 && back.fuel > 45, `the motorcycle is still there, ${back.gap.toFixed(1)} m from where it was left, with ${Math.round(back.fuel)} percent fuel`);

  await go(-84, 366, 3.1, 10);
  await shot('mandi', 1.6);
  const veg = await at(() => { const { game } = window.godda; const u = [...game.uses].filter((q) => q.en === 'Buy vegetables').sort((a, b) => Math.hypot(a.x + 84, a.z - 376) - Math.hypot(b.x + 84, b.z - 376))[0]; if (!u) return null; Object.assign(game.me, { x: u.x, z: u.z }); return game.save.money; });
  await page.waitForTimeout(150);
  await page.keyboard.press('KeyE');
  await until(() => window.godda.game.list.open, 3000);
  await page.keyboard.press(`Digit${await line('Tomatoes')}`);
  await page.waitForTimeout(150);
  await page.keyboard.press('Digit2');
  await page.waitForTimeout(700);
  await page.keyboard.press('ShiftLeft');
  await page.waitForTimeout(900);
  await shot('bargain', 0.5);
  await page.keyboard.press('ShiftLeft');
  await free();
  const spent = veg - (await at(() => window.godda.game.save.money));
  expect(veg !== null && spent > 0 && (await bag('s.tamatar')) === 1, `tomatoes at the market after bargaining: ₹${spent}`);
  await go(4, 6, 0.6, 20);
  await shot('night', 1.2);
};
