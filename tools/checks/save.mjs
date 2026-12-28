export default async ({ page, expect }) => {
  const KEY = 'godda.save.v1';
  const base = await page.evaluate((k) => { window.godda.game.store(); return JSON.parse(localStorage.getItem(k)); }, KEY);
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
