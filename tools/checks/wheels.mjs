export default async ({ page, expect, shot }) => {
  const KEY = 'godda.save.v1';
  const at = (fn, arg) => page.evaluate(fn, arg);
  const until = (fn, ms = 20000, arg = null) => page.waitForFunction(fn, arg, { timeout: ms }).then(() => true, () => false);
  const pump = await at(() => { const { game } = window.godda; const u = [...game.uses].find((q) => q.en === 'Fill up'); return { x: u.x, z: u.z }; });
  const own = [['tractor', 3000], ['escooter', 500], ['sedan', 0], ['cruiser', 120]].map(([m, due], i) => ({ m, x: pump.x + 40 + i * 12, z: pump.z + 6, h: 0, fuel: 8, due }));
  await at(([k, list]) => {
    const { game } = window.godda;
    game.store();
    const s = JSON.parse(localStorage.getItem(k));
    Object.assign(s, { money: 20000, day: 3, hour: 10 });
    s.more['shops.wheels'] = { own: list, fuel: {}, paid: 3 };
    game.store = () => undefined;
    localStorage.setItem(k, JSON.stringify(s));
  }, [KEY, own]);
  await page.reload();
  await page.waitForFunction(() => window.godda, null, { timeout: 30000 });
  await page.click('#play');
  await page.waitForTimeout(500);
  const mine = () => at(() => window.godda.game.vehicles.filter((v) => v.en).map((v) => ({ en: v.en, kind: v.kind })));
  const names = (await mine()).map((v) => v.en);
  expect(names.length === 4, `four own vehicles wait on the street after a reload: ${names.join(', ')}`);

  const floors = await at(() => {
    const { world: w } = window.godda;
    const out = { all: 0, open: 0, where: '' };
    for (const d of new Set([...w.decks.values()].flat())) {
      const n = d.pts.length / 2;
      const [cx, cz] = [0, 1].map((k) => d.pts.filter((_, i) => i % 2 === k).reduce((a, v) => a + v, 0) / n);
      if (d.road || d.y(cx, cz) - w.road(cx, cz) > 2.2) continue;
      let any = false;
      for (let i = 0; i < n; i++) for (const t of [0.1, 0.5, 0.9]) {
        const [x, z] = [cx + (d.pts[i * 2] - cx) * t, cz + (d.pts[i * 2 + 1] - cz) * t];
        const h = d.y(x, z) - w.road(x, z);
        if (h < 0.31 || h > 2.2 || w.buildingAt(x, z)) continue;
        any = true;
        if (!w.push(x, z, 0.6).hit) [out.open, out.where] = [out.open + 1, `${Math.round(x)},${Math.round(z)}`];
      }
      out.all += any;
    }
    return out;
  });
  expect(floors.all > 60 && floors.open === 0, `vehicles cannot sink into any of ${floors.all} raised floors and steps ${floors.where}`);

  for (const [i, name] of names.entries()) {
    await at(([n, p]) => {
      const { game, world } = window.godda;
      const v = game.vehicles.filter((q) => q.en)[n];
      const u = [...game.uses].find((q) => q.en === 'Fill up' && q.x === p.x);
      const road = world.nearest(u.x, u.z, 60);
      for (let r = 3.4; r < 7.4; r += 0.4) for (let a = 0; a < 6.28; a += 0.2) {
        const [x, z] = [u.x + Math.cos(a) * r, u.z + Math.sin(a) * r];
        if (world.push(x, z, 1.4).hit) continue;
        Object.assign(v, { x, z, h: Math.atan2(road.dx, -road.dz), v: 0 });
        Object.assign(game.me, { x: x + 1.2, z, y: world.ground(x, z), v: 0 });
        return;
      }
    }, [i, pump]);
    await page.waitForTimeout(400);
    const hint = await at(() => document.querySelector('#hint').textContent);
    await page.keyboard.press('KeyE');
    await until(() => window.godda.game.me.ride, 5000);
    await page.waitForTimeout(700);
    const state = () => at(() => ({ money: window.godda.game.save.money, text: document.querySelector('#shops span')?.textContent ?? '' }));
    const before = await state();
    if (i < 2) await shot(`pump_${i}`, 0.2);
    await page.keyboard.press('KeyE');
    const asked = await until(() => window.godda.game.list.open, 5000);
    await page.keyboard.press(`Digit${await at(() => document.querySelectorAll('#menu li').length)}`);
    await until(() => window.godda.game.busy, 3000);
    const done = await until(() => !window.godda.game.busy, 30000);
    await page.waitForTimeout(700);
    const after = await state();
    expect(hint.includes(name), `the hint names it: ${hint}`);
    expect(asked && done && / 100%$/.test(after.text) && after.money < before.money, `${name}: ${before.text} to ${after.text} for ₹${before.money - after.money}`);
    await page.keyboard.press('KeyE');
    await page.waitForTimeout(300);
    await at(() => { const { game } = window.godda; if (game.me.ride) game.swap(); });
    await at((n) => { const { game } = window.godda; const v = game.vehicles.filter((q) => q.en)[n]; Object.assign(v, { x: v.x + 60 + n * 14 }); }, i);
  }

  const paid = await at(async () => {
    const { game } = window.godda;
    const was = game.save.money;
    game.save.day += 1;
    await new Promise((ok) => setTimeout(ok, 2500));
    const one = was - game.save.money;
    game.save.day += 1;
    game.save.money = 100;
    await new Promise((ok) => setTimeout(ok, 2500));
    return { one, poor: 100 - game.save.money };
  });
  expect(paid.one === 800 + 200 + 120, `one day costs the instalments of the vehicles bought on credit, and no more than is owed: ₹${paid.one}`);
  expect(paid.poor === 0, 'an empty purse waits without a debt collector');
};
