export default async ({ page, expect }) => {
  const result = await page.evaluate(async () => {
    const { game, world } = window.godda;
    Object.assign(game.me, { x: -4400, z: -3900, y: world.ground(-4400, -3900) });
    for (let i = 0; i < 40 && game.rooms.live.size; i++) await new Promise((ok) => setTimeout(ok, 100));
    const byType = new Map();
    for (const b of world.buildings) {
      const t = game.rooms.typeOf(b);
      if (!t) continue;
      const list = byType.get(t) ?? [];
      if (!list.length) byType.set(t, list);
      if (list.length < 4000) list.push(b);
    }
    const kinds = game.rooms.kinds;
    const out = { types: [], over: [], empty: [], errors: [], unused: [...kinds.keys()].filter((t) => !byType.has(t)) };
    const open = [];
    const measure = (b, type) => {
      const plan = game.rooms.plan(b);
      if (!plan || game.rooms.live.has(b.index)) return null;
      const t0 = performance.now();
      let room;
      try { room = game.rooms.open(b); } catch (e) { out.errors.push(`${type} #${b.index}: ${e.message}`); return null; }
      const ms = performance.now() - t0;
      let [triangles, meshes] = [0, 0];
      const maps = new Set();
      const people = new Set(room.people.flatMap((h) => { const own = []; h.object.traverse((o) => own.push(o)); return own; }));
      room.group.traverse((o) => {
        if (!o.isMesh || people.has(o)) return;
        meshes++;
        const g = o.geometry;
        triangles += ((g.index ? g.index.count : g.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1);
        for (const m of [o.material].flat()) if (m.userData.own && m.map) maps.add(m.map);
      });
      open.push(room);
      return { ms, triangles, meshes, maps: maps.size, people: room.people.length, parts: `${plan.w.toFixed(1)}x${plan.d.toFixed(1)}`, index: b.index };
    };
    const close = () => { for (const room of open.splice(0)) { room.free(); game.rooms.live.delete(room.plan.b.index); } };
    for (const [type, all] of byType) {
      const makes = kinds.get(type).make.length;
      const made = [];
      for (let v = 0; v < makes; v++) {
        const some = all.filter((b) => b.seed % makes === v);
        for (const k of [0, 0.35, 0.7, 0.99]) { const b = some[Math.floor(k * some.length)]; const m = b && measure(b, type); if (m) made.push({ ...m, v }); }
        close();
      }
      await new Promise((ok) => setTimeout(ok, 0));
      if (!made.length) { out.empty.push(type); continue; }
      const top = (key) => made.reduce((a, b) => (b[key] > a[key] ? b : a));
      const mid = [...made].sort((a, b) => a.ms - b.ms)[Math.floor(made.length / 2)].ms;
      out.types.push({ type, homes: all.length, makes, tried: made.length, ms: +mid.toFixed(1), worst: +top('ms').ms.toFixed(1), triangles: Math.round(top('triangles').triangles), meshes: top('meshes').meshes, maps: top('maps').maps, people: top('people').people });
      const t = top('triangles');
      const [faces, parts] = { bikeshow: [220000, 42], carshow: [90000, 26], electronics: [25000, 28], home: [25000, 20] }[type] ?? [25000, 16];
      if (t.triangles > faces) out.over.push(`${type} #${t.index} has ${Math.round(t.triangles)} triangles`);
      if (mid > 14) out.over.push(`${type} takes ${mid.toFixed(0)} ms`);
      if (top('meshes').meshes > parts) out.over.push(`${type} #${top('meshes').index} has ${top('meshes').meshes} meshes`);
    }
    const memory = game.renderer.info.memory;
    const rest = () => new Promise((ok) => setTimeout(ok, 350));
    const sample = [...byType].flatMap(([type, all]) => all.slice(0, 3).map((b) => [b, type]));
    const pass = async () => {
      for (let i = 0; i < sample.length; i += 12) { for (const [b, type] of sample.slice(i, i + 12)) measure(b, type); game.renderer.render(game.scene, game.camera); close(); }
      await rest();
      return { ...memory };
    };
    await pass();
    const first = await pass();
    const last = await pass();
    const shapes = [];
    for (const [type, all] of byType) for (let v = 0; v < kinds.get(type).make.length; v++) { const b = all.find((q) => game.rooms.variant(q) === v && game.rooms.plan(q)); if (b) shapes.push([b, type]); }
    const visit = async () => {
      let models = 0;
      for (const [b, type] of shapes) {
        const m = measure(b, type);
        const [room] = open;
        if (!m || !room) continue;
        const before = memory.geometries;
        try { room.detail(true); game.renderer.render(game.scene, game.camera); if (room.close.length) models++; room.detail(false); } catch (e) { out.errors.push(`${type} #${b.index} up close: ${e.message}`); }
        if (room.close.length || room.glass.length || memory.geometries > before + m.meshes + 1) out.errors.push(`${type} #${b.index} keeps its models`);
        close();
      }
      await rest();
      return { models, ...memory };
    };
    await visit();
    const near = await visit();
    const again = await visit();
    return { ...out, first, last, near, again, shapes: shapes.length, sample: sample.length };
  });
  for (const t of result.types.sort((a, b) => b.worst - a.worst)) console.log(`     ${t.type.padEnd(14)} ${String(t.homes).padStart(5)} buildings, ${t.makes} variants, ${String(t.ms).padStart(5)} ms (worst ${t.worst}), ${t.triangles} triangles, ${t.meshes} meshes, ${t.maps} pictures, ${t.people} people`);
  if (result.unused.length) console.log(`     no building uses: ${result.unused.join(', ')}`);
  expect(!result.errors.length, `every room type opens (${result.errors.slice(0, 5).join('; ')})`);
  expect(!result.empty.length, `every type fits somewhere (${result.empty.join(', ')})`);
  expect(!result.over.length, `rooms keep to their budget (${result.over.slice(0, 8).join('; ')})`);
  expect(Math.abs(result.last.geometries - result.first.geometries) <= 3 && Math.abs(result.last.textures - result.first.textures) <= 3, `opening and closing ${result.sample} rooms again uses no more memory: ${JSON.stringify(result.first)} then ${JSON.stringify(result.last)}`);
  expect(result.near.models > 60 && Math.abs(result.again.geometries - result.near.geometries) <= 3 && Math.abs(result.again.textures - result.near.textures) <= 3, `${result.near.models} of ${result.shapes} layouts show models up close and give their memory back: ${JSON.stringify(result.near)} then ${JSON.stringify(result.again)}`);
};
