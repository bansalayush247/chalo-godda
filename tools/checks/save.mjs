export default async ({ page, expect }) => {
  const KEY = 'godda.save.v1';
  const base = await page.evaluate((k) => { window.godda.game.store(); return JSON.parse(localStorage.getItem(k)); }, KEY);
  const left = await page.evaluate(() => {
    const { game, world } = window.godda;
    for (const id of game.goods.keys()) if (!game.bag.some((q) => q.id === id)) game.give(id);
    const b = world.buildings.find((q) => game.rooms.typeOf(q) === 'school' && Math.hypot(q.cx, q.cz) > 300 && game.rooms.plan(q));
    const plan = game.rooms.plan(b);
    Object.assign(game.me, { x: plan.x, z: plan.z, y: plan.y });
    const room = game.rooms.open(b);
    const [x, z] = room.world(0, -plan.d / 2);
    Object.assign(game.me, { x, z });
    return { kinds: game.goods.size, bag: game.bag.length, door: room.world(plan.door, 0) };
  });
  await page.waitForTimeout(400);
  const inside = await page.evaluate(() => window.godda.game.me.room?.plan.type);
  await page.reload();
  await page.waitForFunction(() => window.godda, null, { timeout: 30000 });
  await page.click('#play');
  await page.waitForTimeout(600);
  const back = await page.evaluate(([dx, dz]) => {
    const { game } = window.godda;
    const { me, camera, bag } = game;
    return { bag: bag.length, away: Math.hypot(me.x - dx, me.z - dz), space: Math.hypot(me.x - camera.position.x, me.z - camera.position.z), hello: document.querySelector('#toasts').textContent };
  }, left.door);
  expect(left.bag === left.kinds && back.bag === left.kinds, `a bag with all ${left.kinds} kinds of things comes back complete: ${back.bag}`);
  expect(inside === 'school' && back.away < 2 && back.space > 3, `who quits inside a school starts ${back.away.toFixed(1)} m from its door, with the camera ${back.space.toFixed(1)} m behind`);
  expect(/Welcome back to Godda/.test(back.hello) && /Your toto waits \d+ m away|beside you/.test(back.hello), 'away from the chowk the greeting says where the toto is');
  const ride = await page.evaluate(() => {
    const { game } = window.godda;
    game.store();
    const [x, z] = [game.save.x, game.save.z];
    Object.assign(game.me, { carrier: { en: '', hi: '', pose: () => ({}), leave: () => undefined }, x: x + 900 });
    game.store();
    game.me.carrier = null;
    const kept = game.save.x === x && game.save.z === z;
    game.me.x = x;
    return kept;
  });
  expect(ride, 'who quits in a moving train starts where they got on');
  const junk = [null, -5, 'x', [], [[1], null, { id: 7, n: 'q' }], { a: { b: [] }, n: 1e99 }];
  const saves = [
    ['broken text', '{"money":'], ['not an object', '42'], ['a list', '[1,2]'],
    ['wild numbers', JSON.stringify({ ...base, money: 1e300, x: 'left', z: -1e9, hour: 99, day: -4, energy: 1e5 })],
    ['wrong types', JSON.stringify({ ...base, money: '50', found: { a: 1 }, bag: [{ id: 5 }, null, { id: '__proto__', n: 3 }, { id: 'no such thing', n: -2 }], worn: ['x', 4], more: 'gone' })],
    ...junk.map((j, i) => [`junk ${i + 1} in every feature`, JSON.stringify({ ...base, more: Object.fromEntries(Object.keys(base.more).map((k) => [k, j])) })]),
    ['junk one level down', JSON.stringify({ ...base, more: Object.fromEntries(Object.entries(base.more).map(([k, v]) => [k, v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).map((q, i) => [q, junk[i % junk.length]])) : junk[4]])) })],
  ];
  const bad = [];
  let now = '';
  page.on('pageerror', (e) => bad.push(`${now}: ${e.message}`));
  for (const [name, text] of saves) {
    now = name;
    await page.evaluate(() => { window.godda.game.store = () => undefined; });
    await page.evaluate(([k, t]) => localStorage.setItem(k, t), [KEY, text]);
    await page.reload();
    const up = await page.waitForFunction(() => window.godda, null, { timeout: 15000 }).then(() => true, () => false);
    if (!up) { bad.push(`${name}: did not load`); continue; }
    await page.click('#play');
    await page.waitForTimeout(450);
    const s = await page.evaluate(() => { const { game, world } = window.godda; const b = world.raw.bounds; return { ok: Number.isFinite(game.me.x) && game.me.x > b.minX && game.me.x < b.maxX && game.me.z > b.minZ && game.me.z < b.maxZ && game.money >= 0 && game.money <= 1e7 && game.hour >= 0 && game.hour < 24 && game.energy >= 0 && game.energy <= 100 && game.bag.every((q) => game.goods.has(q.id) && q.n > 0 && q.n < 1000), frames: game.frames }; });
    if (!s.ok || s.frames < 5) bad.push(`${name}: impossible values`);
  }
  await page.evaluate(([k, t]) => { window.godda.game.store = () => undefined; localStorage.setItem(k, t); }, [KEY, JSON.stringify(base)]);
  expect(!bad.length, `${saves.length} damaged saves load safely, features: ${Object.keys(base.more).join(', ') || 'none yet'} ${[...new Set(bad)].slice(0, 5).join(' | ')}`);
};
