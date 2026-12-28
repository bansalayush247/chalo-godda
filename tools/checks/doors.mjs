export default async ({ page, expect }) => {
  const result = await page.evaluate(() => {
    const { game, world } = window.godda;
    const named = world.raw.places.filter((p) => p.building >= 0).map((p) => world.buildings[p.building]);
    const plain = world.buildings.filter((b) => b.kind === 'shop' && b.place < 0 && b.index % 13 === 0).slice(0, 250);
    const out = { tried: 0, blockedDoor: [], leaked: [], outsideBlocked: 0, ms: 0, worst: [0, ''] };
    for (const b of [...named, ...plain]) {
      const plan = game.rooms.plan(b);
      if (!plan || game.rooms.live.has(b.index)) continue;
      const label = `${plan.place?.name ?? 'shop'} #${b.index} ${plan.type} ${plan.w.toFixed(1)}x${plan.d.toFixed(1)}`;
      const t0 = performance.now();
      const room = game.rooms.open(b);
      const ms = performance.now() - t0;
      out.ms += ms;
      if (ms > out.worst[0]) out.worst = [Math.round(ms), label];
      out.tried++;
      const [ux, uz] = [room.world(0, -1)[0] - room.world(0, 0)[0], room.world(0, -1)[1] - room.world(0, 0)[1]];
      const [sx, sz] = room.world(plan.door, 1.3);
      const other = world.buildingAt(sx, sz);
      let p = { x: sx, z: sz, y: world.level(sx, sz, plan.y) };
      if (other && other !== b) out.outsideBlocked++;
      else {
        for (let i = 0; i < 60 && room.local(p.x, p.z)[1] > -0.9; i++) p = world.walk(p.x, p.y, p.z, ux * 0.06, uz * 0.06, 0.34);
        if (room.local(p.x, p.z)[1] > -0.85) out.blockedDoor.push(label);
      }
      [p.x, p.z] = room.world(plan.door, -0.9);
      p.y = plan.y;
      let a = b.seed % 6;
      for (let i = 0; i < 260; i++) {
        if (i % 26 === 0) a += 2.4;
        p = world.walk(p.x, p.y, p.z, Math.sin(a) * 0.12, Math.cos(a) * 0.12, 0.34);
        const [lx, lz] = room.local(p.x, p.z);
        if (lz > -0.3 && Math.abs(lx - plan.door) < plan.doorW / 2 + 0.3) { [p.x, p.z] = room.world(plan.door, -0.9); a += 1.3; continue; }
        if (!room.inside(p.x, p.z, 0.05)) { out.leaked.push(label); break; }
      }
      room.free();
      game.rooms.live.delete(b.index);
    }
    return { ...out, hollow: world.buildings.filter((b) => b.hollow).length - game.rooms.live.size, uses: game.uses.size };
  });
  console.log(`     ${result.tried} rooms, ${(result.ms / result.tried).toFixed(1)} ms each, slowest ${result.worst.join(' ms ')}, ${result.outsideBlocked} doors face another wall`);
  expect(result.tried > 450, `${result.tried} rooms were opened one after the other`);
  expect(result.blockedDoor.length < result.tried * 0.02, `the way in is free (blocked: ${result.blockedDoor.length} ${result.blockedDoor.slice(0, 4).join('; ')})`);
  expect(!result.leaked.length, `nobody gets out through a wall (${result.leaked.length} ${result.leaked.slice(0, 4).join('; ')})`);
  expect(result.hollow === 0, `closed rooms leave nothing behind (${result.hollow})`);
};
