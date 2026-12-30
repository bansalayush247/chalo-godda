import { readFileSync } from 'node:fs';

/** The town as it stands today: heights from satellites, new houses, the bypass and the railway bank. */
export default async ({ page, expect, shot, go }) => {
  const at = (fn, arg) => page.evaluate(fn, arg);
  const { bypass } = JSON.parse(readFileSync(new URL('../raw/changes.json', import.meta.url), 'utf8'));

  const houses = await at(() => {
    const { world } = window.godda;
    const all = world.buildings;
    const levels = {};
    for (const b of all) levels[b.levels] = (levels[b.levels] ?? 0) + 1;
    const odd = all.filter((b) => !(b.h > 1.8 && b.h < 45) || b.levels < 1);
    const heights = new Set(all.map((b) => Math.round(b.h * 10)));
    return { all: all.length, levels, odd: odd.length, heights: heights.size };
  });
  expect(houses.all > 52000 && houses.all < 54000, `${houses.all} buildings stand in the town`);
  expect(houses.odd === 0 && houses.heights > 30, `buildings have ${houses.heights} different heights, none impossible: storeys ${JSON.stringify(houses.levels)}`);

  const road = await at((trace) => {
    const { world } = window.godda;
    let [worst, wide, blocked, narrow, run] = [0, 0, 0, 0, 0];
    for (let i = 0; i < trace.length; i += 2) {
      const n = world.nearest(trace[i], trace[i + 1], 60, (r) => r.w > 16);
      if (!n) { run++; continue; }
      [narrow, run] = [narrow + run, 0];
      worst = Math.max(worst, n.dist);
      wide = Math.max(wide, n.road.w);
      for (const side of [-0.45, 0, 0.45]) if (world.buildingAt(n.x - n.dz * n.road.w * side, n.z + n.dx * n.road.w * side)) blocked++;
    }
    const [m, last] = [Math.floor(trace.length / 4) * 2, trace.length - 2];
    const whole = world.route(trace[8], trace[9], trace[last - 8], trace[last - 7]);
    const centre = world.route(0, 0, trace[m], trace[m + 1]);
    return { worst, wide, blocked, narrow, past: run, whole: whole.len, centre: centre.len, middle: [trace[m], trace[m + 1]] };
  }, bypass);
  expect(road.narrow === 0 && road.past < 25 && road.worst < 15, `the four-lane bypass follows the satellite trace (at most ${road.worst.toFixed(1)} m off, ${road.wide} m wide) until it joins the highway`);
  expect(road.blocked === 0, `no house stands on the bypass (${road.blocked})`);
  expect(road.whole > 8000 && road.centre > 1500, `it can be driven from end to end (${(road.whole / 1000).toFixed(1)} km) and reached from Kargil Chowk (${(road.centre / 1000).toFixed(1)} km)`);

  const heading = await at(([x, z]) => { const n = window.godda.world.nearest(x, z, 60, (r) => r.w > 16); return [n.x, n.z, Math.atan2(n.dx, -n.dz)]; }, road.middle);
  await go(heading[0], heading[1], heading[2], 11);
  await page.waitForTimeout(1200);
  await shot('bypass');
  expect(await at(() => window.godda.game.renderer.info.render.triangles > 20000), 'the bypass is drawn with the land around it');

  const marks = await at(() => {
    const { game, world } = window.godda;
    const found = (re) => world.raw.places.filter((p) => re.test(p.name)).map((p) => [p.name, Math.round(p.x), Math.round(p.z)]);
    return { tower: Boolean(game.scene.getObjectByName('civic:tower')), names: found(/kargil chowk/i) };
  });
  expect(marks.names.length >= 1 && marks.tower, `Kargil Chowk is on the map: ${JSON.stringify(marks)}`);
};
