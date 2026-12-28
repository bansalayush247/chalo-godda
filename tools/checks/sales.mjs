import { actions } from '../actions.mjs';

const PUBLIC = ['station', 'bank', 'office', 'court', 'post', 'library', 'police', 'hospital', 'clinic', 'school', 'college', 'temple', 'mosque', 'church', 'hotel', 'hall', 'cinema', 'home'];

export default async ({ page, expect }) => {
  const rooms = await page.evaluate((skip) => {
    const { game, world } = window.godda;
    const by = new Map();
    for (const b of world.buildings) {
      const type = game.rooms.typeOf(b);
      const key = `${type} ${game.rooms.variant(b)}`;
      if (type && !skip.includes(type) && !by.has(key) && game.rooms.plan(b)) by.set(key, { label: key, index: b.index, trade: true });
    }
    return [...by.values()];
  }, PUBLIC);
  const shops = await page.evaluate(actions, { spots: rooms, picks: 2 });
  expect(shops.done >= rooms.length && !shops.bad.length, `${shops.done} sales in all ${rooms.length} shop layouts end well, the longest after ${Math.round(shops.longest)} s (${shops.bad.length} not: ${shops.bad.slice(0, 8).join('; ')})`);

  const kinds = await page.evaluate(() => {
    const by = new Map();
    for (const s of window.godda.game.features.find((f) => f.stalls).stalls) if (!by.has(s.kind)) by.set(s.kind, { label: `${s.kind} stall`, x: s.x + Math.sin(s.h) * 1.3, z: s.z - Math.cos(s.h) * 1.3, hour: 12, trade: true });
    return [...by.values()];
  });
  const stalls = await page.evaluate(actions, { spots: kinds, picks: 2 });
  expect(stalls.done >= kinds.length && !stalls.bad.length, `${stalls.done} sales at all ${kinds.length} kinds of stall end well (${stalls.bad.length} not: ${stalls.bad.slice(0, 8).join('; ')})`);
};
