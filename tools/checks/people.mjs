/** The bodies, clothes and manners of the people. */
export default async function ({ page, expect, shot, go }) {
  await go(4, 6, 0, 10);
  const looks = await page.evaluate(() => {
    const Human = window.godda.game.me.human.constructor;
    const wears = { m: ['shirt', 'kurta', 'lungi', 'dhoti', 'uniform'], f: ['saree', 'kurta'] };
    const overs = ['none', 'shawl', 'vest', 'sweater', 'jacket'];
    const heads = ['bare', 'gamcha', 'cap', 'monkey', 'pallu', 'skullcap'];
    const [bad, sizes, shapes] = [[], [[], [], []], new Set()];
    let seed = 1;
    for (const [who, all] of Object.entries(wears)) for (const wear of all) for (const over of overs) for (const head of heads) {
      const h = new Human(seed++, { woman: who === 'f', wear, over, head });
      h.refine();
      const levels = h.object.children[0].levels.map((l) => l.object.geometry);
      levels.forEach((g, i) => {
        sizes[i].push(g.index.count / 3);
        const p = g.attributes.position;
        let [low, high, wide] = [9, -9, 0];
        for (let k = 0; k < p.count; k++) { low = Math.min(low, p.getY(k)); high = Math.max(high, p.getY(k)); wide = Math.max(wide, Math.abs(p.getX(k)), Math.abs(p.getZ(k))); }
        if (!(low > -0.06 && low < 0.06 && high > 1.55 && high < 2 && wide < 0.75)) bad.push(`${who} ${wear} ${over} ${head} ${i}: ${low.toFixed(2)} ${high.toFixed(2)} ${wide.toFixed(2)}`);
      });
      shapes.add(sizes[0].at(-1));
      levels.forEach((g) => g.dispose());
    }
    const most = sizes.map((s) => Math.max(...s));
    return { count: sizes[0].length, least: Math.min(...sizes[0]), most, shapes: shapes.size, bad };
  });
  expect(!looks.bad.length, `${looks.count} ways to dress keep the size of a person ${looks.bad.slice(0, 3).join('; ')}`);
  expect(looks.least > 6000, `every body is finely modelled from near (${looks.least} faces or more)`);
  expect(looks.most[1] < 12000 && looks.most[2] < 3500, `people get simpler with distance ${JSON.stringify(looks.most)}`);
  expect(looks.shapes > 60, `${looks.shapes} different outfits`);

  const lazy = await page.evaluate(() => {
    const { game } = window.godda;
    const times = [];
    let same = true;
    for (let i = 0; i < 40; i++) {
      const t = performance.now();
      const h = new game.me.human.constructor(i * 7 + 500);
      times.push(performance.now() - t);
      const [near, further] = h.object.children[0].levels.map((l) => l.object.geometry);
      same &&= near === further;
    }
    const [mine] = game.me.human.object.children[0].levels.map((l) => l.object.geometry);
    return { same, mine: mine.index.count / 3, ms: times.sort((a, b) => a - b)[20] };
  });
  expect(lazy.same && lazy.mine > 12000, `the finest shape is made only for people seen from near (${lazy.mine} faces for the player)`);
  expect(lazy.ms < 3, `a new person takes ${lazy.ms.toFixed(1)} ms`);

  const moves = await page.evaluate(() => {
    const { game } = window.godda;
    const h = new game.me.human.constructor(77, { woman: false, wear: 'shirt' });
    const patch = h.object.children[1];
    const hands = () => { h.object.updateMatrixWorld(true); return h.object.children[0].levels[0].object.skeleton.bones.map((b) => b.matrixWorld.elements.slice(12, 15)); };
    for (let i = 0; i < 40; i++) h.update(0.05, 0);
    const [still, onFoot] = [hands(), patch.visible];
    let far = 0;
    for (let i = 0; i < 40; i++) { h.update(0.05, 1.3); far = Math.max(far, ...hands().map((b, k) => Math.hypot(b[0] - still[k][0], b[1] - still[k][1], b[2] - still[k][2]))); }
    h.seat(true);
    h.update(0.05, 0);
    return { onFoot, seated: patch.visible, far, broken: hands().flat().some((v) => !Number.isFinite(v)) };
  });
  expect(moves.onFoot && !moves.seated, 'a soft shadow lies under the feet of those who stand');
  expect(moves.far > 0.1 && moves.far < 0.8 && !moves.broken, `walking moves the limbs (${moves.far.toFixed(2)} m)`);
  await shot('street');
}
