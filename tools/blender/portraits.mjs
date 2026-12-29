/** Photographs eight of the game's own people for the frames in its shops: node tools/blender/portraits.mjs. Run it after a build. */
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const BROWSERS = ['/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
const LOOKS = [
  [{ woman: true, wear: 'saree', over: 'none', head: 'bare', scale: 1 }, '#7f9fb8'], [{ woman: false, wear: 'shirt', over: 'jacket', head: 'bare', scale: 1, face: 'moustache' }, '#a8413a'],
  [{ woman: true, wear: 'salwar', over: 'none', head: 'bare', scale: 1 }, '#c9b48f'], [{ woman: false, wear: 'kurta', over: 'vest', head: 'bare', scale: 1, face: 'glasses' }, '#6f8a72'],
  [{ woman: false, wear: 'shirt', over: 'none', head: 'bare', scale: 1, face: 'clean' }, '#9fb4c4'], [{ woman: true, wear: 'saree', over: 'shawl', head: 'bare', scale: 1 }, '#8f4a5a'],
  [{ woman: false, wear: 'kurta', over: 'none', head: 'bare', scale: 1, face: 'beard' }, '#c4b9a6'], [{ woman: true, wear: 'salwar', over: 'sweater', head: 'bare', scale: 1 }, '#5f7fa0'],
];
const port = await new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
const server = spawn('node', [here('../play.mjs'), '--no-open'], { env: { ...process.env, PORT: String(port) }, stdio: 'pipe' });
await new Promise((ok) => server.stdout.once('data', ok));
const { existsSync } = await import('node:fs');
const browser = await chromium.launch({ executablePath: BROWSERS.find(existsSync), args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--disable-speech-api'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.waitForFunction(() => window.godda, null, { timeout: 60000 });
  await page.click('#play');
  await page.waitForTimeout(1500);
  const data = await page.evaluate(async (looks) => {
    const { game } = window.godda;
    const { scene, camera, renderer, me } = game;
    const Human = me.human.constructor;
    const Colour = scene.fog.color.constructor;
    const sheet = document.createElement('canvas');
    [sheet.width, sheet.height] = [1024, 640];
    const g = sheet.getContext('2d');
    g.filter = 'brightness(1.25)';
    game.save.hour = 10;
    await new Promise((ok) => setTimeout(ok, 800));
    renderer.setAnimationLoop(null);
    const was = scene.children.filter((o) => o.visible && !o.isLight && !o.target);
    was.forEach((o) => { o.visible = false; });
    for (const [i, [look, back]] of looks.entries()) {
      const h = new Human(700 + i * 91, look, true);
      h.object.position.set(0, 300, 0);
      scene.add(h.object);
      scene.background = new Colour(back);
      camera.position.set(0.12, 301.52, -1.35);
      camera.lookAt(0, 301.47, 0);
      [camera.fov, camera.aspect] = [26, 0.8];
      camera.updateProjectionMatrix();
      renderer.setSize(512, 640, false);
      for (let k = 0; k < 3; k++) renderer.render(scene, camera);
      g.drawImage(renderer.domElement, (i % 4) * 256, Math.floor(i / 4) * 320, 256, 320);
      scene.remove(h.object);
    }
    return sheet.toDataURL('image/jpeg', 0.92);
  }, LOOKS);
  const { writeFile } = await import('node:fs/promises');
  await writeFile(here('textures/portraits.jpg'), Buffer.from(data.split(',')[1], 'base64'));
  console.log('portraits.jpg');
} finally {
  await browser.close().catch(() => undefined);
  server.kill();
}
