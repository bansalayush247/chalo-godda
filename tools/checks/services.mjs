import { actions } from '../actions.mjs';

const PUBLIC = ['bank', 'office', 'court', 'post', 'library', 'police', 'hospital', 'clinic', 'school', 'college', 'temple', 'mosque', 'church', 'hotel', 'hall', 'cinema', 'home', 'station'];

export default async ({ page, expect }) => {
  const rooms = await page.evaluate((types) => {
    const { game, world } = window.godda;
    const by = new Map(types.map((t) => [t, []]));
    for (const b of world.buildings) { const t = game.rooms.typeOf(b); if (by.has(t) && game.rooms.plan(b)) by.get(t).push(b.index); }
    return [...by].flatMap(([t, all]) => [0, 0.3, 0.7].map((k) => all[Math.floor(all.length * k)]).filter((i, n, l) => i !== undefined && l.indexOf(i) === n).map((index) => ({ label: t, index })));
  }, PUBLIC);
  const out = await page.evaluate(actions, { spots: rooms, picks: 3, hurry: true });
  expect(out.done > rooms.length && !out.bad.length, `${out.done} things done in ${rooms.length} public rooms end well (${out.bad.length} not: ${out.bad.slice(0, 8).join('; ')})`);
};
