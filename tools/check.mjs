// Plays the built game in a real browser. `node tools/check.mjs` runs all of tools/checks, or only the names given.
import { spawn } from 'node:child_process';
import { mkdirSync, readdirSync } from 'node:fs';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const names = process.argv.slice(2);
const all = readdirSync(new URL('./checks/', import.meta.url)).filter((f) => f.endsWith('.mjs')).map((f) => f.slice(0, -4));
const queue = names.length ? names : all;
const port = await new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
const home = `http://127.0.0.1:${port}/`;
const server = spawn('node', [fileURLToPath(new URL('./play.mjs', import.meta.url)), '--no-open'], { env: { ...process.env, PORT: String(port) }, stdio: 'pipe' });
await new Promise((ok) => server.stdout.once('data', ok));
const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH ?? '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--disable-speech-api'] });
const failures = [];

async function run(name) {
  const out = `shots/${name}`;
  mkdirSync(out, { recursive: true });
  const expect = (ok, what) => { console.log(ok ? 'ok  ' : 'FAIL', `${name}: ${what}`); if (!ok) failures.push(`${name}: ${what}`); };
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();
  const [errors, outside] = [new Set(), new Set()];
  page.on('pageerror', (e) => errors.add(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.add(m.text()); });
  page.on('request', (r) => { if (!r.url().startsWith(home) && !/^(data|blob):/.test(r.url())) outside.add(r.url()); });
  const shot = async (file, wait = 0.9) => { await page.waitForTimeout(wait * 1000); await page.screenshot({ path: `${out}/${file}.jpg`, quality: 80 }); };
  /** Moves the player: world x, z, heading and optionally the hour. */
  const go = (x, z, yaw = 0, hour) => page.evaluate(([px, pz, y, h]) => {
    const { game, world } = window.godda;
    if (game.me.ride) Object.assign(game.me.ride, { x: px, z: pz, h: y, v: 0 });
    Object.assign(game.me, { x: px, z: pz, y: world.level(px, pz, world.ground(px, pz) + 1), h: y, v: 0 });
    game.cam.yaw = y;
    game.cam.idle = 0;
    if (h !== undefined) game.save.hour = h;
  }, [x, z, yaw, hour]);
  /** Puts the player into the room of a building, at room coordinates, facing the back wall. */
  const enter = (index, x = 0, z = -1) => page.evaluate(([i, rx, rz]) => {
    const { game, world } = window.godda;
    const plan = game.rooms.plan(world.buildings[i]);
    if (!plan) return null;
    Object.assign(game.me, { x: plan.x, z: plan.z });
    const room = game.rooms.open(world.buildings[i]);
    const [wx, wz] = room.world(rx, rz);
    Object.assign(game.me, { x: wx, z: wz, y: plan.y, h: -plan.ry, v: 0 });
    game.cam.yaw = -plan.ry;
    return { type: plan.type, w: plan.w, d: plan.d };
  }, [index, x, z]);
  try {
    const t0 = Date.now();
    await page.goto(home);
    await page.waitForFunction(() => window.godda, null, { timeout: 60000 }).catch(() => undefined);
    if (!(await page.evaluate(() => Boolean(window.godda)))) throw new Error(`did not load: ${await page.textContent('#count')}`);
    if (name === 'core') await page.screenshot({ path: `${out}/title.jpg`, quality: 80 });
    await page.click('#play');
    await page.waitForTimeout(500);
    const { default: check } = await import(`./checks/${name}.mjs`);
    await check({ page, expect, shot, go, enter });
    console.log(`     ${name}: ${Math.round((Date.now() - t0) / 1000)} s`);
  } catch (e) {
    expect(false, `stopped: ${e instanceof Error ? e.message : e}`);
  }
  expect(!outside.size, `no requests leave this computer ${[...outside].slice(0, 3)}`);
  expect(!errors.size, `no page errors ${[...errors].slice(0, 5).join(' | ')}`);
  await context.close();
}

const line = [...queue];
await Promise.all([0, 1].map(async () => { for (let n = line.shift(); n; n = line.shift()) await run(n); }));
await browser.close();
server.kill();
console.log(failures.length ? `${failures.length} failed` : 'all passed');
process.exit(failures.length ? 1 : 0);
