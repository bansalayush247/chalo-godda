/** Runs in the page. Does everything there is to do in the given spots, without waiting for real time, and says what went wrong. */
export const actions = async ({ spots, picks, hurry }) => {
  const { game, world } = window.godda;
  const tick = () => new Promise((ok) => { const c = new MessageChannel(); c.port1.onmessage = () => ok(); c.port2.postMessage(0); });
  const human = game.me.human;
  const out = { done: 0, longest: 0, bad: [] };
  const draw = game.renderer.render;
  game.renderer.render = () => undefined;
  const sum = () => `${game.save.money} ${game.save.energy} ${game.save.hour} ${JSON.stringify(game.save.bag)} ${game.save.worn} ${JSON.stringify(game.save.more)}`;
  for (const s of spots) {
    game.save.hour = s.hour ?? 11;
    let label = s.label;
    let mine = [];
    const arrive = () => {
      if (s.index === undefined) {
        Object.assign(game.me, { x: s.x, z: s.z, y: world.level(s.x, s.z, world.ground(s.x, s.z) + 1), h: 0, v: 0 });
        return [...game.uses].filter((u) => Math.hypot(u.x - s.x, u.z - s.z) < 3);
      }
      const b = world.buildings[s.index];
      const plan = game.rooms.plan(b);
      Object.assign(game.me, { x: plan.x, z: plan.z, y: plan.y, v: 0 });
      const room = game.rooms.open(b);
      const [x, z] = room.world(0, -0.8);
      Object.assign(game.me, { x, z, y: plan.y, h: -plan.ry });
      label = `${plan.type} ${game.rooms.variant(b)} #${b.index}`;
      return [...game.uses].filter((u) => room.inside(u.x, u.z, 0.6) && Math.abs((u.y ?? plan.y) - plan.y) < 1);
    };
    arrive();
    for (let i = 0; i < 45; i++) { game.update(1 / 30); if (i % 5 === 0) await tick(); }
    mine = arrive().map((u) => u.en);
    if (!mine.length) { out.bad.push(`${label}: nothing to do`); continue; }
    for (const name of mine) for (let n = 0; n < picks; n++) {
      if (s.hour !== undefined || n) game.save.hour = s.hour ?? 11;
      Object.assign(game.save, { money: 500000, energy: 50 });
      const use = arrive().find((u) => u.en === name && (!u.when || u.when()));
      if (!use) continue;
      Object.assign(game.me, { x: use.x, z: use.z });
      const [over, before] = [{ yes: false, why: '' }, sum()];
      Promise.resolve().then(() => use.run()).then(() => { over.yes = true; }, (e) => { over.yes = true; over.why = e.message; });
      let [steps, asked] = [0, 0];
      for (; steps < 1500 && !(over.yes && !game.busy); steps++) {
        if (game.list.open) { const rows = document.querySelectorAll('#menu li').length; game.list.key(`Digit${Math.min(9, 1 + ((asked++ ? 0 : n * 2 + (s.index ?? 0)) % rows))}`); }
        if (game.acting && (hurry || n)) game.hurry = true;
        game.update(1 / 30);
        await tick();
      }
      const what = `${label} "${name}" ${n + 1}`;
      out.done++;
      if (!hurry && !n) out.longest = Math.max(out.longest, steps / 30);
      if (over.why) out.bad.push(`${what}: ${over.why}`);
      if (!over.yes || game.busy) { out.bad.push(`${what}: never ends`); return out; }
      if (s.trade && n === 0 && sum() === before) out.bad.push(`${what}: changed nothing`);
      if (game.me.carrier) { game.me.carrier.leave(); for (let i = 0; i < 90 && game.me.carrier; i++) { game.update(1 / 30); await tick(); } }
      if (game.me.carrier) { out.bad.push(`${what}: the player cannot get up`); return out; }
      if (human.at !== 'stand') { out.bad.push(`${what}: left in pose ${human.at}`); human.pose('stand'); }
      if (human.held.some(Boolean)) { out.bad.push(`${what}: something stays in the hand`); human.hold(null); human.hold(null, 'left'); }
    }
  }
  game.renderer.render = draw;
  return out;
};
