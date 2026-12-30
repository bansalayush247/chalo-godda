/** The map: search, addresses, DIGIPIN codes, the way there and the toto that takes the player. */
export default async ({ page, expect, shot, go }) => {
  const at = (fn, arg) => page.evaluate(fn, arg);
  const until = (fn, ms = 6000, arg = null) => page.waitForFunction(fn, arg, { timeout: ms }).then(() => true, () => false);
  await go(4, 6, 0, 11);
  await page.waitForTimeout(400);

  await page.keyboard.press('KeyM');
  expect(await at(() => !document.getElementById('atlas').hidden && document.getElementById('hud').hidden), 'M opens the map');
  expect(await until(() => window.godda.game.atlas.waiting === 0, 20000), 'the town seen from above is drawn');
  await shot('town', 0.3);

  const find = async (text) => {
    await page.fill('#find', text);
    const rows = await at(() => [...document.querySelectorAll('#found li')].map((e) => e.textContent));
    if (rows.length) await page.keyboard.press('Enter'); else await page.fill('#find', '');
    return { rows, card: rows.length ? await at(() => { const s = document.getElementById('spot'); return s.hidden ? '' : s.innerText; }) : '' };
  };
  const pinned = await at(() => window.godda.game.map.addresses.of(0, 0).pin);
  expect(/^[2-9CFJKLMPT]{3}-[2-9CFJKLMPT]{3}-[2-9CFJKLMPT]{4}$/.test(pinned), `Kargil Chowk has the DIGIPIN ${pinned}`);
  const dak = await at(() => window.godda.game.map.addresses.of((77.213033 - 87.21476) * 101088.9, (24.82938 - 28.622788) * 110770.7).pin);
  expect(dak === '39J-49L-L8T4', `the code of India Post's own example comes out right (${dak})`);

  const latin = await find('sadar hosp');
  expect(/hospital/i.test(latin.rows[0] ?? '') && latin.card.includes('814133'), `a name is found: ${latin.rows[0]}`);
  await until(() => window.godda.game.atlas.waiting === 0, 20000);
  await shot('address', 0.3);
  const hindi = await find('कारगिल');
  expect(/Kargil/.test(hindi.rows.join()), `a Hindi name is found: ${hindi.rows[0]}`);
  const code = await find(pinned.replaceAll('-', '').toLowerCase());
  expect(code.card.includes(pinned), 'a DIGIPIN leads back to its own square');
  expect((await find('zzqqxx')).rows.length === 0 && (await find('2222222222')).rows.length === 0, 'nonsense and codes of other towns find nothing');

  const homes = await at(() => {
    const { game, world } = window.godda;
    const some = world.buildings.filter((b, i) => i % 97 === 0 && !b.gone);
    const cards = some.map((b) => game.map.addresses.of(b.cx, b.cz));
    return { all: some.length, bare: cards.filter((a) => !a.area || !a.pin || !a.hi).length, pins: new Set(cards.map((a) => a.pin)).size, invented: cards.filter((a) => /(house|makan|ward|flat) ?(no|number)|h\.? ?no/i.test(`${a.en} ${a.near} ${a.area}`)).length };
  });
  expect(homes.bare === 0 && homes.pins > homes.all * 0.99 && homes.invented === 0, `${homes.all} houses have an address, ${homes.pins} different codes, no made-up house numbers`);

  const target = await at(() => { const p = window.godda.world.raw.places.find((q) => q.cat === 'hospital' && /sadar/i.test(q.name)); return { x: p.x, z: p.z }; });
  await at(({ x, z }) => window.godda.game.map.show(x, z), target);
  await page.locator('#spot button', { hasText: 'रास्ता दिखाइए' }).click();
  expect(await at(() => document.getElementById('atlas').hidden && !document.getElementById('hud').hidden && window.godda.game.route.length > 4), 'the way there is shown and the map closes');

  await page.keyboard.press('KeyM');
  await at(({ x, z }) => window.godda.game.map.show(x, z), target);
  const before = await at(() => window.godda.game.save.money);
  await page.locator('#spot button', { hasText: 'टोटो से जाइए' }).click();
  expect(await until(() => window.godda.game.me.carrier, 14000), 'a toto comes and the player gets in');
  await shot('cab', 0.5);
  const there = await until(() => !window.godda.game.busy, 30000);
  const end = await at(({ x, z }) => { const { me, save } = window.godda.game; return { far: Math.hypot(me.x - x, me.z - z), money: save.money, riding: Boolean(me.carrier) }; }, target);
  expect(there && !end.riding && end.far < 120 && end.money < before, `the ride ends ${Math.round(end.far)} m from the hospital and costs ₹${before - end.money}`);

  for (const [w, h] of [[1920, 1080], [1024, 640]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(300);
    const out = await at(() => ['mini', 'where', 'purse', 'task', 'quick'].filter((id) => { const r = document.getElementById(id).getBoundingClientRect(); return r.width && (r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1); }));
    expect(!out.length, `the interface fits on ${w} by ${h} (${out})`);
    await shot(`hud-${w}`, 0.3);
  }
  await page.setViewportSize({ width: 1280, height: 720 });
};
