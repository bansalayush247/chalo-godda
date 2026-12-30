export default async ({ page, expect, shot, go }) => {
  const at = (fn, arg) => page.evaluate(fn, arg);
  const until = (fn, ms = 6000, arg = null) => page.waitForFunction(fn, arg, { timeout: ms }).then(() => true, () => false);
  const hold = async (key, ms) => { await page.keyboard.down(key); await page.waitForTimeout(ms); await page.keyboard.up(key); };
  const quiet = () => at(() => { const { game } = window.godda; for (const v of [...game.vehicles]) if (v !== game.me.ride) game.removeVehicle(v); });

  const real = {
    tower: [10.1, -2.9, 1], gantry: [-365.1, -168.7, 2], panitanki: [-94.5, -10.5, 1], bowl: [41, 296, 1], funnel: [-765, 143, 1],
    exchange: [-216.3, -51.8, 1], monopole: [-635.8, -154.3, 1], slim: [-1982.3, -669.2, 1], guyed: [-150.6, 1095.6, 1],
    25480: [-2179, -34, 14], 49423: [-764, 5320, 45], 14338: [59, 618, 32], 12358: [-226, 2783, 12],
    10764: [-279, 184, 8], 12963: [-201, 178.5, 8], 10776: [-242.6, 307.8, 4], canopy1: [3272, 2926.4, 1], canopy2: [-173.8, 1954.7, 1],
  };
  await until(() => window.godda.game.scene.getObjectByName('civic:canopy2') && window.godda.game.city.custom.has(10776), 8000);
  await quiet();
  const found = await at((list) => {
    const { game } = window.godda;
    return Object.entries(list).map(([name, [x, z, near]]) => {
      const o = Number(name) ? game.city.custom.get(Number(name)) : game.scene.getObjectByName(`civic:${name}`);
      let [top, parts] = [o, 0];
      while (top?.parent) top = top.parent;
      o?.traverse((n) => { if (n.isMesh) parts += n.geometry.attributes.position.count; });
      const gap = o ? Math.hypot(o.position.x - x, o.position.z - z) : 1e9;
      return { name, ok: top === game.scene && gap <= near && parts > 600, gap: Math.round(gap * 10) / 10 };
    });
  }, real);
  expect(found.every((f) => f.ok), `${found.length} landmarks stand in the drawn scene at their real places ${JSON.stringify(found.filter((f) => !f.ok))}`);
  const hidden = await at(() => { const { city } = window.godda.game; return [25480, 49423, 14338, 12358, 10764, 12963, 10776, 12575].filter((i) => !city.homes.kept.has(i)); });
  expect(!hidden.length, `the generic buildings behind them are gone ${hidden}`);

  const tower = await at(async () => {
    const { game, world } = window.godda;
    const root = game.scene.getObjectByName('civic:tower');
    const { x, z } = root.position;
    const parts = [];
    root.traverse((o) => { if (o.isMesh) parts.push(o); });
    const bulbs = parts.find((o) => !o.parent.isLOD);
    const lit = [];
    for (const hour of [11, 21]) { Object.assign(game.me, { x: x + 4, z: z + 4 }); game.save.hour = hour; await new Promise((ok) => setTimeout(ok, 900)); lit.push(bulbs.visible); }
    const inside = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; let [px, pz] = [x + Math.cos(a) * 4, z + Math.sin(a) * 4]; for (let k = 0; k < 60; k++) { const p = world.walk(px, world.ground(px, pz), pz, -Math.cos(a) * 0.08, -Math.sin(a) * 0.08, 0.34); [px, pz] = [p.x, p.z]; } return Math.hypot(px - x, pz - z); });
    const box = parts[0].geometry.boundingBox ?? (parts[0].geometry.computeBoundingBox(), parts[0].geometry.boundingBox);
    return { lit, near: Math.min(...inside), high: box.max.y, road: world.nearest(x, z, 30).dist - world.nearest(x, z, 30).road.w / 2 };
  });
  expect(!tower.lit[0] && tower.lit[1], `the lights on the tower burn at night only ${tower.lit}`);
  expect(tower.near > 1.7 && tower.high > 10 && tower.high < 12 && tower.road > 2, `the tower is ${tower.high.toFixed(1)} m tall, stands beside the road and nobody climbs its railing ${tower.near.toFixed(2)}`);
  await go(-1, -13, 2.4, 10.25);
  await shot('tower', 0.5);

  for (const [index, name, type, back, hour] of [[25480, 'station', 'station', 24, 11], [49423, 'collectorate', 'office', 9, 11], [14338, 'hospital', 'hospital', 13, 14], [12358, 'hotel', 'hotel', 4.6, 11], [10764, 'zila_parishad', 'office', 7.4, 11], [12963, 'nagar_parishad', 'office', 4.6, 11], [10776, 'vikas_bhawan', 'office', 5.4, 14]]) {
    const plan = await at(([i, d]) => {
      const { game, world } = window.godda;
      const p = game.rooms.plan(world.buildings[i]);
      const [s, c] = [Math.sin(p.ry), Math.cos(p.ry)];
      return p && { type: p.type, x: p.x + p.door * c + s * d, z: p.z - p.door * s + c * d, h: -p.ry, y: p.y };
    }, [index, back]);
    if (!plan) { expect(false, `${name}: no room plan`); continue; }
    await go(plan.x, plan.z, plan.h, hour);
    await quiet();
    const live = await until((i) => window.godda.game.rooms.live.has(i), 12000, index);
    await shot(`${name}_door`, 0.3);
    await page.keyboard.down('ShiftLeft');
    await page.keyboard.down('KeyW');
    const inside = await until((i) => window.godda.game.me.room?.plan.b.index === i, 20000, index);
    await page.waitForTimeout(250);
    await page.keyboard.up('KeyW');
    await page.keyboard.up('ShiftLeft');
    const seen = await at((i) => { const { game } = window.godda; const r = game.me.room; return { type: r?.plan.type, floor: r && Math.abs(game.me.y - r.plan.y) < 0.15, model: game.city.custom.get(i).visible }; }, index);
    expect(live && inside && seen.type === type && plan.type === type && seen.floor && !seen.model, `${name}: walked ${back} m from outside through the real door into a ${seen.type} room`);
    await at(() => { const { me } = window.godda.game; if (me.room) { const [x, z] = me.room.world(me.room.plan.door, -0.8); Object.assign(me, { x, z, v: 0 }); } });
    await page.waitForTimeout(250);
    await page.keyboard.press('KeyE');
    expect(await until(() => !window.godda.game.me.room && !window.godda.game.busy, 15000), `${name}: E walks back out`);
    const again = await at((i) => window.godda.game.city.custom.get(i).visible, index);
    expect(again, `${name}: the model is back outside`);
  }

  const posts = await at(() => {
    const { game, world } = window.godda;
    const local = (i, x, z) => { const p = game.rooms.plan(world.buildings[i]); const [s, c] = [Math.sin(p.ry), Math.cos(p.ry)]; return [p.x + x * c + z * s, p.z - x * s + z * c]; };
    const list = [['canopy', ...local(25480, 5.8, 18)], ['arch pier', ...local(25480, -5.05, 15)], ['arch wall', ...local(25480, 12, 15)], ['porch', ...local(49423, 3.15, 8.55)], ['fountain', ...local(49423, 0, 26.6)], ['hospital porch', ...local(14338, 2.45, 8)], ['ambulance', ...local(14338, -12.3, 6.2)], ['tower', game.city.tower.x + 2.1, game.city.tower.z], ['bowl', 41 + Math.sin(0.2) * 7.4, 296 + Math.cos(0.2) * 7.4], ['funnel', -765, 143], ['mast', -150.55, 1095.56], ['canopy column', 3277.5, 2931.16], ['canopy pillar', -173.97, 1950.15], ['verandah', ...local(12963, 2.05, 1.91)]];
    return list.map(([name, x, z]) => {
      let bad = 0;
      for (let a = 0; a < 6.28; a += 0.7) {
        let p = { x: x + Math.sin(a) * 6, z: z + Math.cos(a) * 6 };
        p.y = world.ground(p.x, p.z);
        for (let t = 0; t < 130; t++) p = world.walk(p.x, p.y, p.z, -Math.sin(a) * 0.06, -Math.cos(a) * 0.06, 0.34);
        if (Math.hypot(p.x - x, p.z - z) < 0.3) bad++;
      }
      return [name, bad];
    });
  });
  expect(posts.every(([, bad]) => !bad), `columns and walls are solid: ${posts.length} tried from 9 sides each ${JSON.stringify(posts.filter(([, bad]) => bad))}`);
  const free = await at(() => {
    const { game, world } = window.godda;
    const p = game.rooms.plan(world.buildings[25480]);
    const [s, c] = [Math.sin(p.ry), Math.cos(p.ry)];
    const path = [];
    for (let z = 55; z > 8; z -= 0.5) { const [x, wz] = [p.x + z * s, p.z + z * c]; if (z < 36 && z > 30) continue; if (world.push(x, wz, 0.34, world.ground(x, wz)).hit) path.push(z); }
    const roads = [];
    for (const r of world.raw.roads) for (let i = 0; i + 3 < r.pts.length; i += 2) {
      if (![[-2160, -34], [-365, -168], [3272, 2926], [-174, 1955], [-277, 184], [-202, 180], [-216, 2784]].some(([x, z]) => Math.hypot(r.pts[i] - x, r.pts[i + 1] - z) < 60)) continue;
      for (let t = 0; t <= 1; t += 0.05) { const [x, z] = [r.pts[i] + (r.pts[i + 2] - r.pts[i]) * t, r.pts[i + 1] + (r.pts[i + 3] - r.pts[i + 1]) * t]; if (world.push(x, z, 1.1).hit) roads.push([r.id, Math.round(x), Math.round(z)]); }
    }
    return { path, roads };
  });
  expect(!free.path.length && !free.roads.length, `the garden path, the arch and the lanes are clear ${JSON.stringify(free)}`);

  const ride = await at(() => {
    const { game, world } = window.godda;
    const g = game.scene.getObjectByName('civic:gantry').position;
    const n = world.nearest(g.x, g.z, 20, (r) => r.cls === 'trunk');
    const s = n.dx * -n.x + n.dz * -n.z > 0 ? 1 : -1;
    const [dx, dz, off] = [n.dx * s, n.dz * s, 2];
    const [x, z] = [n.x - dx * 24 + dz * off, n.z - dz * 24 - dx * off];
    const v = game.addVehicle('truck', x, z, Math.atan2(dx, -dz));
    Object.assign(game.me, { x: x + 2.6, z, room: null });
    game.save.hour = 11;
    game.swap();
    game.cam.yaw = v.h;
    return { riding: game.me.ride === v, g: [g.x, g.z], d: [dx, dz] };
  });
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(1500);
  await shot('gantry', 0);
  const passed = await until(([g, d]) => { const { me } = window.godda.game; return me.ride && (me.x - g[0]) * d[0] + (me.z - g[1]) * d[1] > 9; }, 9000, [ride.g, ride.d]);
  await page.keyboard.up('KeyW');
  const speed = await at(() => window.godda.game.me.v);
  expect(ride.riding && passed && speed > 3, `a truck drives under the gantry without touching it, at ${Math.round(speed * 3.6)} km/h`);
  await at(() => { const { game } = window.godda; if (game.me.ride) { game.me.ride.v = 0; game.swap(); } });
  await quiet();

  const night = await at(async () => {
    const { game } = window.godda;
    const lit = () => { let n = 0; for (const i of [25480, 49423, 14338, 12358, 10764, 12963, 10776]) game.city.custom.get(i).traverse((o) => { if (o.isMesh && o.visible && o.material.type === 'MeshBasicMaterial' && !o.material.map) n++; }); return n; };
    const out = [];
    for (const h of [12, 21]) { game.save.hour = h; await new Promise((ok) => setTimeout(ok, 1000)); out.push(lit()); }
    return out;
  });
  expect(night[0] === 0 && night[1] === 7, `windows and signs glow only after dark: ${night}`);
  await go(-2122, -38, -1.57, 20);
  await shot('station_night');
  await go(-722, 5344, -1.15, 11);
  await shot('collectorate');
  const cost = await at(() => { const { render } = window.godda.game.renderer.info; return [render.calls, render.triangles]; });
  const rate = (drawn) => at((on) => new Promise((ok) => { const { game } = window.godda; game.scene.visible = on; const f = game.frames; setTimeout(() => { game.scene.visible = true; ok((game.frames - f) / 1.5); }, 1500); }), drawn);
  const [fps, most] = [await rate(true), await rate(false)];
  expect(fps > 30 || (fps > 28 && most < fps + 2), `in front of the Collectorate: ${Math.round(fps)} frames per second, ${Math.round(most)} with nothing drawn, ${cost[0]} calls, ${cost[1]} triangles`);
  await hold('KeyS', 100);
  const boards = await page.evaluate(() => {
    const { city, w } = window.godda.game;
    const by = new Map(w.raw.places.map((p) => [p.id, p]));
    const own = new Set([...city.custom.keys()].filter((i) => w.buildings[i].place >= 0).map((i) => w.raw.places[w.buildings[i].place].id));
    return { twice: [...own].filter((id) => !city.signs.skip.has(id)).map((id) => by.get(id).name), lost: [...city.signs.skip].filter((id) => !own.has(id) && by.get(id)?.building !== -1).map((id) => by.get(id)?.name ?? id) };
  });
  expect(!boards.twice.length && !boards.lost.length, `landmarks carry their own name once, and no other place lost its board ${[...boards.twice, ...boards.lost].join(', ')}`);
};
