export default async ({ page, expect, shot, go }) => {
  const at = (fn, arg) => page.evaluate(fn, arg);
  const until = (fn, ms = 6000, arg = null) => page.waitForFunction(fn, arg, { timeout: ms }).then(() => true, () => false);
  const hold = async (keys, ms) => { for (const k of keys) await page.keyboard.down(k); await page.waitForTimeout(ms); for (const k of [...keys].reverse()) await page.keyboard.up(k); };
  const REAL = [['Maa Vaishnavi Durga Mandir', 11905, -116, 2918], ['Ratneshwar Nath Mandir', 33975, 343, -1005], ['Badi Durga Mandir', 14663, 168, 62], ['Jama Masjid', 12911, -180, 723], ['Godda College', 7952, -582, 3158], ['Civil Court', 13398, -11, 144], ['Old Collectorate', 10756, -302, 467], ['Head Post Office', 14283, 106, 56], ['Godda Nagar Thana', 12931, -221, 641], ['Krist Raja church', 28581, -796, -124], ['Gayatri Mandir', 9478, -502, 1551]];
  await until(() => window.godda.game.scene.getObjectByName('jail') && window.godda.game.scene.getObjectByName('shrine 3'), 9000);

  const stand = await at((list) => {
    const { game, world } = window.godda;
    return list.map(([name, i, x, z]) => { const o = game.city.custom.get(i); const b = world.buildings[i]; if (!o) return [name, 999]; const p = o.position; let d = 1e9; for (let k = 0; k < b.pts.length; k += 2) d = Math.min(d, Math.hypot(b.pts[k] - p.x, b.pts[k + 1] - p.z)); return [name, Math.round(Math.hypot((b.cx - x) * (i === 10756 ? 0 : 1), (b.cz - z) * (i === 10756 ? 0 : 1))), d < 20, !game.city.homes.spires.has(i)]; });
  }, REAL);
  expect(stand.every(([, d, near, bare]) => d < 6 && near && bare), `${stand.length} landmark buildings stand on their real footprints: ${stand.map(([n, d]) => `${n} ${d} m`).join(', ')}`);
  const spots = await at(() => {
    const { game, world } = window.godda;
    const p = (n) => game.scene.getObjectByName(n)?.position;
    const [cg, tg, mu, sh, j] = [p('college gate'), p('temple gate'), p('muller'), p('shivganga'), p('jail')];
    const rd = (q) => { const n = world.nearest(q.x, q.z, 60); return n.dist - n.road.w / 2; };
    const towers = world.raw.marks.filter((m) => m.kind === 'watchtower').length;
    return { college: cg && Math.round(rd(cg) * 10) / 10, temple: tg && Math.round(rd(tg) * 10) / 10, muller: mu && Math.round(Math.hypot(mu.x - 339, mu.z - 269)), shiv: sh && Math.round(Math.hypot(sh.x - 343, sh.z + 1005)), jail: Boolean(j), towers };
  });
  expect(spots.college > 0 && spots.college < 8 && spots.temple > 0 && spots.temple < 8, `both gates stand beside their real road (${spots.college} m and ${spots.temple} m from its edge)`);
  expect(spots.muller < 90 && spots.shiv < 26 && spots.jail && spots.towers === 4, `Muller's steps on the mapped pond, Shivganga steps ${spots.shiv} m behind the temple, jail with ${spots.towers} mapped towers`);

  const open = await at(() => {
    const { game, world } = window.godda;
    const e = game.scene.getObjectByName('eidgah');
    const [s, c] = [Math.sin(e.rotation.y), Math.cos(e.rotation.y)];
    let past = 0;
    for (let x = -12.5; x <= 12.5; x += 0.5) for (const side of [-1, 1]) {
      let p = { x: e.position.x + x * c + side * 2.4 * s, z: e.position.z - x * s + side * 2.4 * c };
      p.y = world.ground(p.x, p.z);
      for (let k = 0; k < 60; k++) p = world.walk(p.x, p.y, p.z, -side * s * 0.09, -side * c * 0.09, 0.34);
      if (((p.x - e.position.x) * s + (p.z - e.position.z) * c) * side < 0) past++;
    }
    const kerb = [1, 2, 3].map((n) => { const q = game.scene.getObjectByName(`shrine ${n}`).position; const r = world.nearest(q.x, q.z, 40); return Math.round((r.dist - r.road.w / 2) * 10) / 10; });
    return { away: Math.round(Math.hypot(e.position.x + 361, e.position.z - 809)), faces: (360 - (e.rotation.y * 180) / Math.PI) % 360, past, kerb };
  });
  const rad = Math.PI / 180;
  const [here, there, dl] = [24.83 * rad, 21.4225 * rad, (39.8262 - 87.21) * rad];
  const mecca = (360 + Math.atan2(Math.sin(dl) * Math.cos(there), Math.cos(here) * Math.sin(there) - Math.sin(here) * Math.cos(there) * Math.cos(dl)) / rad) % 360;
  expect(open.away < 15 && open.past === 0 && Math.abs(open.faces - mecca) < 1.5, `the Eidgah wall stands ${open.away} m from its map mark, faces Mecca (${open.faces.toFixed(1)} of ${mecca.toFixed(1)} degrees) and cannot be walked through (${open.past} of 102 tries)`);
  expect(open.kerb.every((d) => d > 1.8 && d < 7), `three small shrines stand clear of the road: ${open.kerb.join(', ')} m from its edge`);

  const inside = [];
  for (const [name, i] of REAL) {
    const p = await at((k) => { const { game, world } = window.godda; const q = game.rooms.plan(world.buildings[k]); const far = { 12911: 3.6, 14663: 3.4, 33975: 4.2, 9478: 2.7 }[k] ?? 6; const [s, c] = [Math.sin(q.ry), Math.cos(q.ry)]; return { x: q.x + far * s, z: q.z + far * c, h: -q.ry, y: q.y, g: world.ground(q.x + far * s, q.z + far * c) }; }, i);
    await go(p.x, p.z, p.h, 11);
    await until((k) => window.godda.game.rooms.live.has(k), 3000, i);
    await page.keyboard.down('ShiftLeft');
    await page.keyboard.down('KeyW');
    const ok = await until((k) => window.godda.game.me.room?.plan.b.index === k, 3500, i);
    await page.keyboard.up('KeyW');
    await page.keyboard.up('ShiftLeft');
    inside.push([name, ok, Math.round((p.y - p.g) * 100) / 100]);
  }
  expect(inside.every(([, ok]) => ok), `held keys lead through the real door into a room at ${inside.filter(([, ok]) => ok).length} of ${inside.length}: ${inside.map(([n, ok, up]) => `${n} ${ok ? `+${up} m` : 'NO'}`).join(', ')}`);

  for (const [name, start] of [['college gate', 9], ['temple gate', 6]]) {
    await at(([n, d]) => {
      const { game } = window.godda;
      const o = game.scene.getObjectByName(n);
      const [s, c] = [Math.sin(o.rotation.y), Math.cos(o.rotation.y)];
      if (game.me.ride) game.swap();
      const v = game.vehicles.find((q) => q.kind === 'toto' && !q.ai);
      Object.assign(v, { x: o.position.x + s * d, z: o.position.z + c * d, h: Math.atan2(-s, c), v: 0 });
      Object.assign(game.me, { x: v.x + c * 1.4, z: v.z - s * 1.4, v: 0 });
      game.cam.yaw = v.h;
    }, [name, start]);
    await page.waitForTimeout(150);
    await page.keyboard.press('KeyE');
    const riding = await until(() => window.godda.game.me.ride?.kind === 'toto', 1500);
    await page.keyboard.down('KeyW');
    const through = await until((n) => { const { game } = window.godda; const o = game.scene.getObjectByName(n); const [dx, dz] = [game.me.x - o.position.x, game.me.z - o.position.z]; return dx * Math.sin(o.rotation.y) + dz * Math.cos(o.rotation.y) < -3.5; }, 9000, name);
    if (name === 'college gate') await shot('toto', 0);
    await page.keyboard.up('KeyW');
    expect(riding && through, `a toto drives under the ${name} (${riding ? 'got in' : 'did not get in'})`);
    await page.keyboard.down('Space');
    await until(() => Math.abs(window.godda.game.me.v) < 0.4, 2500);
    await page.keyboard.up('Space');
  }
  await at(() => { const { game } = window.godda; if (game.job) game.endJob('', ''); if (game.me.ride) { game.me.ride.v = 0; game.swap(); } });

  for (const [name, x] of [['muller', 0], ['shivganga', 1]]) {
    const w = await at(([n, lx]) => { const { game, world } = window.godda; const o = game.scene.getObjectByName(n); const [s, c] = [Math.sin(o.rotation.y), Math.cos(o.rotation.y)]; const p = { x: o.position.x + lx * c - s, z: o.position.z - lx * s - c }; const water = world.raw.water.map((q) => ({ y: q.y, d: Math.min(...q.pts.map((v, i) => (i % 2 ? 1e9 : Math.hypot(v - p.x, q.pts[i + 1] - p.z)))) })).sort((a, b) => a.d - b.d)[0].y; return { ...p, h: Math.atan2(s, -c), top: o.position.y, water }; }, [name, x]);
    await go(w.x, w.z, w.h, 11);
    await page.waitForTimeout(200);
    for (let i = 0, last = null; i < 12; i++) {
      await hold(['KeyW'], 1000);
      const spot = await at(() => [window.godda.game.me.x, window.godda.game.me.z]);
      if (last && Math.hypot(spot[0] - last[0], spot[1] - last[1]) < 0.3) break;
      last = spot;
    }
    const a = await at(() => { const { me } = window.godda.game; return { x: me.x, y: me.y, z: me.z }; });
    if (name === 'muller') await shot('steps', 0);
    await hold(['ShiftLeft', 'KeyW'], 1200);
    const b = await at(() => { const { me } = window.godda.game; return { x: me.x, y: me.y, z: me.z }; });
    expect(w.top - a.y > (w.top - w.water) * 0.8 && Math.abs(b.y - w.water) < 0.4 && Math.hypot(a.x - b.x, a.z - b.z) < 0.6, `${name}: walked ${(w.top - b.y).toFixed(1)} m down the steps, stopped at the water (${(b.y - w.water).toFixed(2)} m from its level)`);
  }
  const banks = await at(() => {
    const { world } = window.godda;
    let [tried, wet] = [0, 0];
    const inRing = (x, z, p) => { let s = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) s = !s; return s; };
    for (const q of world.raw.water.filter((r) => [81.64, 86.34].includes(r.y))) {
      const [cx, cz] = [0, 1].map((k) => q.pts.filter((_, i) => i % 2 === k).reduce((a, b) => a + b, 0) / (q.pts.length / 2));
      for (let a = 0; a < 6.28; a += 0.1) {
        let p = { x: cx + Math.sin(a) * 135, z: cz + Math.cos(a) * 135 };
        p.y = world.ground(p.x, p.z);
        tried++;
        for (let i = 0; i < 1300; i++) { const n = world.walk(p.x, p.y, p.z, -Math.sin(a) * 0.1, -Math.cos(a) * 0.1, 0.34); if (Math.hypot(n.x - p.x, n.z - p.z) < 0.004) break; p = n; }
        if (p.y < q.y - 0.3 && inRing(p.x, p.z, q.pts)) wet++;
      }
    }
    return { tried, wet };
  });
  expect(banks.wet === 0, `nobody walks into the two ponds: ${banks.tried} ways tried, ${banks.wet} got wet`);

  const jail = await at(() => {
    const { world } = window.godda;
    const lines = world.raw.marks.filter((m) => m.kind === 'jailwall').map((m) => m.pts);
    const ring = [...lines.find((p) => Math.hypot(p[0] + 46.4, p[1] - 524.8) < 2), ...[4, 5, 6, 7].flatMap((k) => { const g = world.buildings[13366].pts; return [g[k * 2], g[k * 2 + 1]]; })];
    const inside = (x, z) => { let s = false; for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) if (ring[i + 1] > z !== ring[j + 1] > z && x < ((ring[j] - ring[i]) * (z - ring[i + 1])) / (ring[j + 1] - ring[i + 1]) + ring[i]) s = !s; return s; };
    const [cx, cz] = [-95, 520];
    let [tried, over, crossed, sides] = [0, 0, 0, 0];
    for (let a = 0; a < 6.283; a += 0.035) {
      let far = 0;
      for (let r = 0; r < 130; r += 1) if (inside(cx + Math.sin(a) * r, cz + Math.cos(a) * r)) far = r;
      for (const away of [2.2, 9]) {
        let p = { x: cx + Math.sin(a) * (far + away), z: cz + Math.cos(a) * (far + away) };
        const free = world.push(p.x, p.z, 0.4, world.ground(p.x, p.z));
        p = { x: free.x, z: free.z, y: world.ground(free.x, free.z) };
        if (inside(p.x, p.z) || (world.buildingAt(p.x, p.z) && !world.buildingAt(p.x, p.z).hollow)) continue;
        tried++;
        for (let i = 0; i < 300; i++) { p = world.walk(p.x, p.y, p.z, -Math.sin(a) * 0.09, -Math.cos(a) * 0.09, 0.34); if (inside(p.x, p.z) && !world.buildingAt(p.x, p.z)) { over++; break; } }
      }
    }
    for (const l of lines) for (let i = 0; i + 3 < l.length; i += 2) {
      const [ex, ez] = [l[i + 2] - l[i], l[i + 3] - l[i + 1]];
      const L = Math.hypot(ex, ez);
      for (let t = 1; t < L - 1; t += 2) for (const s of [-1, 1]) {
        const [nx, nz] = [(-ez / L) * s, (ex / L) * s];
        const [mx, mz] = [l[i] + (ex * t) / L, l[i + 1] + (ez * t) / L];
        let p = { x: mx + nx * 1.4, z: mz + nz * 1.4 };
        p.y = world.ground(p.x, p.z);
        if (world.buildingAt(p.x, p.z) || world.buildingAt(mx, mz)) continue;
        sides++;
        for (let k = 0; k < 40; k++) p = world.walk(p.x, p.y, p.z, -nx * 0.08, -nz * 0.08, 0.34);
        if ((p.x - mx) * nx + (p.z - mz) * nz < 0 && Math.hypot(p.x - mx, p.z - mz) < 2) crossed++;
      }
    }
    return { tried, over, sides, crossed };
  });
  expect(jail.tried > 150 && jail.over === 0 && jail.crossed === 0, `the jail keeps everyone out: ${jail.tried} walks from all sides, ${jail.over} got in; ${jail.sides} tries straight at a wall, ${jail.crossed} crossed`);
  const front = await at(() => { const { game, world } = window.godda; const o = game.city.custom.get(13366); const [s, c] = [Math.sin(o.rotation.y), Math.cos(o.rotation.y)]; return { x: o.position.x + s * 5, z: o.position.z + c * 5, h: Math.atan2(-s, c), plan: game.rooms.plan(world.buildings[13366]) }; });
  await go(front.x, front.z, front.h, 11);
  await hold(['KeyW'], 2600);
  expect(front.plan === null && (await at(() => !window.godda.game.me.room)), 'the jail gate stays shut and has no room behind it');
  const crew = await at(() => [window.godda.game.city.custom.get(13366), window.godda.game.scene.getObjectByName('jail')].map((o) => o.userData.people()));
  expect(crew[0] === 2 && crew[1] === 0, `people come out when the player is near: ${crew[0]} at the jail gate`);
  await go(4, 6, 0.6, 11);
  await page.waitForTimeout(900);
  const left = await at(() => [...window.godda.game.city.custom.values()].filter((o) => o.userData.people && Math.hypot(o.position.x - 4, o.position.z - 6) > 135).reduce((n, o) => n + o.userData.people(), 0));
  expect(left === 0, `they are gone again when the player is away: ${left} left`);

  const bell = await at(() => { const { game, world } = window.godda; const u = [...game.uses].filter((q) => q.en === 'Ring the bell').sort((a, b) => Math.hypot(a.x - 168, a.z - 62) - Math.hypot(b.x - 168, b.z - 62))[0]; Object.assign(game.me, { x: u.x, z: u.z + 0.2, y: world.level(u.x, u.z, world.ground(u.x, u.z) + 1) }); return Boolean(u); });
  await page.waitForTimeout(300);
  await page.keyboard.press('KeyE');
  await page.waitForTimeout(700);
  expect(bell && (await at(() => window.godda.game.busy)), 'E rings a temple bell, acted out');
  await until(() => !window.godda.game.busy, 6000);
};
