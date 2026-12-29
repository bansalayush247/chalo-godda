export default async ({ page, expect, shot, go }) => {
  const at = (fn, arg) => page.evaluate(fn, arg);
  const facts = await at(() => {
    const { world } = window.godda;
    const places = world.raw.places;
    const chowk = (n) => places.find((p) => p.name === n);
    return {
      all: places.length,
      cut: places.filter((p) => /( [A-Z]|Servic|Automobil|Automo|Aut|Privat|Hima|Asha|SLEEP|गाँधीनग)$/.test(p.name) || p.name !== p.name.trim()).map((p) => p.name),
      astray: places.filter((p) => p.building >= 0 && Math.hypot(p.dx - p.x, p.dz - p.z) > 70).map((p) => p.name),
      twice: places.filter((p) => p.building >= 0 && places.some((q) => q !== p && q.building === p.building)).map((p) => p.name),
      nahar: ['Bank of India', 'Blackberrys', 'The Raymond shop'].map((n) => { const [p, c] = [chowk(n), chowk('Nahar Chowk')]; return p && c ? Math.round(Math.hypot(p.x - c.x, p.z - c.z)) : 1e6; }),
      wrong: ['Syndicate Bank-Godda', 'Star Computers', 'Chanakya International School'].filter(chowk),
    };
  });
  expect(facts.all > 250 && !facts.cut.length, `${facts.all} places carry whole names ${facts.cut}`);
  expect(!facts.astray.length && !facts.twice.length, `every board hangs on one building at its own place ${[...facts.astray, ...facts.twice]}`);
  expect(facts.nahar.every((d) => d < 200), `shops with a Nahar Chowk address stand at Nahar Chowk (${facts.nahar} m)`);
  expect(!facts.wrong.length, `listings that contradict themselves are left out ${facts.wrong}`);

  for (const [name, x, z] of [['कारगिल चौक', 0, 6], ['नहर चौक', -174, 1319], ['प्रधान डाकघर, गोड्डा', 97, 70]]) {
    await go(x, z);
    const ok = await page.waitForFunction((n) => document.getElementById('where').textContent.startsWith(n), name, { timeout: 6000 }).then(() => true, () => false);
    expect(ok, `the label names the nearest place: ${name}, shown ${await at(() => document.getElementById('where').textContent)}`);
  }
  await go(0, 6);
  await page.keyboard.press('m');
  await shot('map');
};
