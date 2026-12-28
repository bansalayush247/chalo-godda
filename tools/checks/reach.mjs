export default async ({ page, expect }) => {
  const result = await page.evaluate(async () => {
    const { game, world } = window.godda;
    const stand = (tx, tz, y, slack) => {
      const p = world.push(tx, tz, 0.34, y);
      const wall = world.buildingAt(p.x, p.z);
      if (Math.hypot(p.x - tx, p.z - tz) > slack || (wall && !wall.hollow)) return null;
      const up = world.level(p.x, p.z, y);
      return Math.abs(up - y) > 0.6 ? null : [p.x, up, p.z];
    };
    const flood = (x0, y0, z0, step, ok, goal, done) => {
      const seen = new Set(['0,0']);
      const rows = [[[0, 0, x0, y0, z0]]];
      const spots = [];
      for (let low = 0; low < rows.length && spots.length < 60000; ) {
        const next = rows[low]?.pop();
        if (!next) { low++; continue; }
        const [i, j, x, y, z] = next;
        spots.push([x, z]);
        if (done?.(x, z)) return { spots, found: true };
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const k = `${i + a},${j + b}`;
          const [tx, tz] = [x0 + (i + a) * step, z0 + (j + b) * step];
          if (seen.has(k) || !ok(tx, tz)) continue;
          const p = stand(tx, tz, y, step / 2);
          if (!p) continue;
          seen.add(k);
          const row = goal ? Math.round(Math.hypot(p[0] - goal.x, p[2] - goal.z) / step) : 0;
          (rows[row] ??= []).push([i + a, j + b, ...p]);
          low = Math.min(low, row);
        }
      }
      return { spots, found: false };
    };
    const named = world.raw.places.filter((p) => p.building >= 0).map((p) => world.buildings[p.building]);
    const plain = world.buildings.filter((b) => b.place < 0 && b.index % 11 === 0 && game.rooms.typeOf(b)).slice(0, 160);
    const out = { rooms: 0, uses: 0, cut: [], far: [] };
    for (const b of new Set([...named, ...plain])) {
      const plan = game.rooms.plan(b);
      if (!plan || game.rooms.live.has(b.index)) continue;
      if (out.rooms % 40 === 0) await new Promise((ok) => setTimeout(ok, 0));
      const before = new Set(game.uses);
      const room = game.rooms.open(b);
      const mine = [...game.uses].filter((u) => !before.has(u));
      const label = `${plan.place?.name ?? 'unnamed'} #${b.index} ${plan.type} ${plan.w.toFixed(1)}x${plan.d.toFixed(1)}`;
      out.rooms++;
      const [x, z] = room.world(plan.door, -0.8);
      const inner = flood(x, plan.y, z, 0.3, (a, c) => room.inside(a, c, 0.1), null).spots;
      for (const u of mine) {
        out.uses++;
        if (room.inside(u.x, u.z, 0.3) && !inner.some(([a, c]) => Math.hypot(a - u.x, c - u.z) <= u.r)) out.far.push(`${label}: ${u.en}`);
      }
      const street = world.nearest(plan.x, plan.z, 150);
      if (street) {
        const way = flood(x, plan.y, z, 0.35, (a, c) => Math.hypot(a - x, c - z) < 170, street, (a, c) => { const n = world.nearest(a, c, 12); return n && n.dist < n.road.w / 2 + 0.6; });
        if (!way.found) out.cut.push(`${label} after ${way.spots.length} steps, street ${street.dist.toFixed(0)} m`);
      }
      room.free();
      game.rooms.live.delete(b.index);
    }
    return out;
  });
  console.log(`     ${result.rooms} rooms, ${result.uses} things to do`);
  console.log(`     no way to the street: ${result.cut.length} ${result.cut.slice(0, 40).join('; ')}`);
  expect(result.rooms > 450, `${result.rooms} rooms were tried`);
  expect(!result.cut.length, `every room can be walked to from a street (cut off: ${result.cut.length})`);
  expect(!result.far.length, `everything inside can be walked to (${result.far.length} ${result.far.slice(0, 8).join('; ')})`);
};
