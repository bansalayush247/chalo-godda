/** The look of the street: vehicles, trees, roof edges and the light through the day. */
export default async function ({ page, expect, shot, go }) {
  const first = await page.evaluate(() => {
    const { game } = window.godda;
    const { x, z } = game.me;
    const cars = game.vehicles.filter((v) => v.kind === 'car').map((v) => Math.hypot(v.x - x, v.z - z));
    return { cars: Math.round(Math.min(...cars)), kinds: new Set(game.vehicles.map((v) => v.kind)).size };
  });
  expect(first.cars >= 12, `the nearest car leaves the first picture free (${first.cars} m)`);
  expect(first.kinds >= 4, `${first.kinds} kinds of vehicles stand about`);

  const shapes = await page.evaluate(() => {
    const { game } = window.godda;
    const seen = new Map();
    for (const v of game.vehicles) v.mesh.traverse((o) => { if (o.isInstancedMesh) seen.set(o.geometry.uuid, { faces: o.geometry.index.count / 3, picture: o.material.map?.image?.width ?? 0 }); });
    return [...seen.values()];
  });
  expect(shapes.length >= 8 && shapes.every((s) => s.picture >= 1024), `vehicles have full pictures ${JSON.stringify(shapes.map((s) => s.picture))}`);
  expect(shapes.some((s) => s.faces > 8000) && shapes.some((s) => s.faces < 2000), 'vehicles have a near and a far shape');

  const cost = async (x, z, yaw, hour) => {
    await go(x, z, yaw, hour);
    await page.waitForTimeout(700);
    return page.evaluate(() => window.godda.game.renderer?.info.render.triangles ?? 0);
  };
  const faces = [await cost(4, 6, 0, 10), await cost(4, 6, 2, 10), await cost(-14, 14, 4, 10)];
  expect(Math.max(...faces) < 2_500_000, `the chowk stays light enough to draw (${Math.max(...faces)} faces)`);
  await shot('day');

  const light = async (hour) => { await go(4, 6, 0, hour); await page.waitForTimeout(400); return page.evaluate(() => window.godda.game.light); };
  const [noon, dusk, night] = [await light(12), await light(17.2), await light(21)];
  expect(noon === 1 && dusk > 0.2 && dusk < 0.8 && night === 0, `noon ${noon}, dusk ${dusk.toFixed(2)}, night ${night}`);
  await shot('night');
}
