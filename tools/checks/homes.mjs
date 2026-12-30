/** Opens many ordinary homes, looks through the door and tries the ways inside; runs inside the page. */
const visitMany = async () => {
  const { game, world } = window.godda;
  const out = { homes: 0, named: [], none: 0, tried: 0, empty: [], shut: [], errors: [], ms: 0, worst: 0, tris: 0, same: 0, pairs: 0, kinds: new Set(), seats: 0, stoves: 0 };
  const all = world.buildings.filter((b) => ['house', 'hut'].includes(game.rooms.typeOf(b)));
  out.homes = all.length;
  out.named = all.filter((b) => b.place >= 0).map((b) => world.raw.places[b.place].name);
  const step = Math.floor(all.length / 220);
  for (let i = 0; i < all.length; i += step) {
    const b = all[i];
    const plan = game.rooms.plan(b);
    if (!plan) { out.none++; continue; }
    let [best, near] = [999, null];
    for (const o of world.around(b.cx, b.cz, 80)) if (o !== b && game.rooms.typeOf(o) === plan.type) { const d = Math.hypot(o.cx - b.cx, o.cz - b.cz); if (d < best) [best, near] = [d, o]; }
    if (near) { out.pairs++; if (game.rooms.variant(near) === game.rooms.variant(b)) out.same++; }
    if (game.rooms.live.has(b.index)) continue;
    out.tried++;
    const t = performance.now();
    try {
      const before = new Set(game.uses);
      const room = game.rooms.open(b);
      const ms = performance.now() - t;
      out.ms += ms;
      out.worst = Math.max(out.worst, ms);
      out.kinds.add(`${plan.type}${game.rooms.variant(b)}`);
      let tris = 0;
      const folk = new Set(room.people.map((h) => h.object));
      const add = (o) => { if (folk.has(o)) return; if (o.isMesh) tris += ((o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1); o.children.forEach(add); };
      add(room.group);
      out.tris = Math.max(out.tris, tris);
      for (let k = 0; k < 6; k++) room.update(0.016, 5);
      const own = [...game.uses].filter((u) => !before.has(u));
      if (!room.people.length || room.taken.length < 3 || own.length !== 1) out.empty.push(`${plan.type} ${b.index} people ${room.people.length} pieces ${room.taken.length} uses ${own.length}`);
      let [x, z] = room.world(0, 1.2);
      const [tx, tz] = [own[0]?.x ?? x, own[0]?.z ?? z];
      for (const [gx, gz] of [room.world(0, -0.95), [tx, tz]]) for (let k = 0; k < 60; k++) { const d = Math.hypot(gx - x, gz - z); if (d < 0.05) break; const go = Math.min(d, 0.08); const s = world.push(x + ((gx - x) / d) * go, z + ((gz - z) / d) * go, 0.28, plan.y); [x, z] = [s.x, s.z]; }
      if (Math.hypot(tx - x, tz - z) > 1.5) out.shut.push(`${plan.type} ${b.index} stops ${Math.hypot(tx - x, tz - z).toFixed(1)} m before the family`);
      room.detail(true);
      room.detail(false);
      room.free();
      game.rooms.live.delete(b.index);
    } catch (e) { out.errors.push(`${plan.type} ${b.index}: ${e.message}`); }
    if (i % (step * 20) === 0) await new Promise((ok) => setTimeout(ok, 0));
  }
  return { ...out, kinds: out.kinds.size, ms: out.ms / out.tried };
};

export default async ({ page, expect, shot, go, enter }) => {
  const r = await page.evaluate(visitMany);
  console.log(`     ${r.homes} open homes, ${r.tried} visited, ${r.none} too small, ${r.ms.toFixed(1)} ms each (worst ${r.worst.toFixed(0)}), at most ${Math.round(r.tris)} triangles from the street, ${r.same} of ${r.pairs} like the next one`);
  expect(r.homes > 8000 && !r.named.length, `about one ordinary home in four can be entered and no named place became one ${r.named.slice(0, 3)}`);
  expect(!r.errors.length, `every home opens ${r.errors.slice(0, 3).join('; ')}`);
  expect(!r.empty.length, `every home is furnished and has somebody to talk to ${r.empty.slice(0, 3).join('; ')}`);
  expect(r.shut.length <= r.tried * 0.02, `the way from the street to the family is free ${r.shut.slice(0, 4).join('; ')}`);
  expect(r.kinds === 12 && r.same < r.pairs * 0.1, 'neighbouring homes differ');
  expect(r.ms < 8 && r.tris < 25000, 'homes are quick to build and light from the street');

  await go(0, 12, 0, 11);
  await page.waitForTimeout(3500);
  const town = await page.evaluate(() => { const { game } = window.godda; const t = [...game.rooms.live.values()].map((q) => q.plan.type); return { all: t.length, homes: t.filter((k) => k === 'house' || k === 'hut').length }; });
  expect(town.homes <= 7 && town.all - town.homes >= 6, `homes do not crowd out the shops at Kargil Chowk (${town.homes} of ${town.all} open rooms)`);

  const index = await page.evaluate(() => { const { game, world } = window.godda; return world.buildings.filter((b) => game.rooms.typeOf(b) === 'house' && game.rooms.variant(b) === 0 && (game.rooms.plan(b)?.w ?? 0) > 5).sort((a, b) => Math.hypot(a.cx, a.cz) - Math.hypot(b.cx, b.cz))[0].index; });
  await enter(index, 0, -1);
  await page.waitForTimeout(600);
  expect((await page.textContent('#toasts')).includes('Namaste'), 'the family greets a visitor');
  await shot('namaste', 0.3);
  await page.evaluate(() => { const { game } = window.godda; const u = [...game.uses].filter((q) => q.en === 'Talk').sort((a, b) => Math.hypot(a.x - game.me.x, a.z - game.me.z) - Math.hypot(b.x - game.me.x, b.z - game.me.z))[0]; Object.assign(game.me, { x: u.x, z: u.z }); game.save.energy = 40; });
  await page.waitForTimeout(300);
  const ask = async (n) => { await page.keyboard.press('KeyE'); await page.waitForSelector('#menu li'); await page.locator('#menu li').nth(n).click(); };
  await page.keyboard.press('KeyE');
  await page.waitForSelector('#menu li');
  await shot('menu', 0.8);
  expect(await page.evaluate(async () => { const img = document.querySelector('#menu li img'); if (!img) return false; await img.decode(); const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.drawImage(img, 0, 0, 32, 32); const d = g.getImageData(0, 0, 32, 32).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) n++; return n > 60; }), 'the list shows a picture of the tea, indoors too');
  await page.locator('#menu li').nth(0).click();
  const seen = new Set();
  for (let i = 0; i < 60; i++) {
    await page.waitForTimeout(250);
    const s = await page.evaluate(() => { const { game } = window.godda; return { busy: game.busy, energy: game.energy, pose: game.me.human.at, cup: game.me.human.held.length }; });
    if (s.pose === 'sit') seen.add('sit');
    if (s.cup && !seen.has('cup')) { seen.add('cup'); await shot('tea', 0.7); }
    if (!s.busy) break;
  }
  const after = await page.evaluate(() => { const { game } = window.godda; return { busy: game.busy, energy: game.energy, pose: game.me.human.at, cup: game.me.human.held.length, inside: Boolean(game.me.room) }; });
  expect(seen.has('sit') && seen.has('cup'), `the visitor sits down and is handed a cup (${[...seen]})`);
  expect(!after.busy && after.energy > 45 && after.pose === 'stand' && !after.cup && after.inside, `tea gives strength and the scene ends properly ${JSON.stringify(after)}`);
  await page.evaluate(() => { const { game } = window.godda; const u = [...game.uses].filter((q) => q.en === 'Talk').sort((a, b) => Math.hypot(a.x - game.me.x, a.z - game.me.z) - Math.hypot(b.x - game.me.x, b.z - game.me.z))[0]; Object.assign(game.me, { x: u.x, z: u.z }); });
  await page.waitForTimeout(300);
  await ask(1);
  await page.waitForTimeout(700);
  const way = await page.evaluate(() => { const { game, world } = window.godda; const p = world.raw.places.find((q) => game.aim && q.dx === game.aim.x && q.dz === game.aim.z); return { name: p?.name, fresh: Boolean(p) && !game.found.includes(p.id), said: document.getElementById('toasts').textContent }; });
  expect(way.fresh && way.said.includes(way.name), `they point out the nearest real place not yet seen: ${way.name}`);
  await page.waitForFunction(() => !window.godda.game.busy);
  await ask(2);
  await page.waitForTimeout(700);
  expect(/Godda|Jharkhand|Hansdiha|Collectorate|station|Kargil/.test(await page.textContent('#toasts')), 'they tell a true thing about Godda');
  await page.waitForFunction(() => !window.godda.game.busy);
};
