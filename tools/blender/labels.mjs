// Draws the lettering and the town map that the Blender models wear: node tools/blender/labels.mjs (build the game first).
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const out = fileURLToPath(new URL('./textures/', import.meta.url));
mkdirSync(out, { recursive: true });
const FONT = '"Kohinoor Devanagari", "Nirmala UI", "Noto Sans Devanagari", sans-serif';
const digits = ['१२', '१', '२', '३', '४', '५', '६', '७', '८', '९', '१०', '११'];
const ticks = Array.from({ length: 60 }, (_, i) => `<rect x="${i % 5 ? 254.5 : 252}" y="34" width="${i % 5 ? 3 : 8}" height="${i % 5 ? 14 : 26}" transform="rotate(${i * 6} 256 256)"/>`).join('');
const numerals = digits.map((d, i) => `<text x="${256 + Math.sin((i * Math.PI) / 6) * 160}" y="${256 - Math.cos((i * Math.PI) / 6) * 160}" dy=".36em" text-anchor="middle" font-size="60" font-weight="600">${d}</text>`).join('');
const LABELS = {
  dial: [512, 512, `<svg width="512" height="512" fill="#1b1d22" font-family='${FONT}'><rect width="512" height="512" fill="#f3ecd8"/>${ticks}${numerals}<text x="256" y="348" text-anchor="middle" font-size="24" fill="#8d2a1a">गोड्डा</text></svg>`],
  chowk: [1024, 144, `<div style="background:#232a4c;color:#f4f1e6;height:100%;display:flex;gap:44px;align-items:center;justify-content:center"><b style="font-size:84px">कारगिल चौक</b><b style="font-size:46px">KARGIL CHOWK</b></div>`],
  plate: [512, 128, '<div style="background:#1f7a43;color:#fbfaf0;height:100%;display:grid;place-items:center;font:700 80px Arial;border:7px solid #fbfaf0;letter-spacing:5px">JH 17</div>'],
  toto: [1024, 200, '<div style="background:#174c93;color:#ffd23c;height:100%;display:grid;place-items:center"><b style="font-size:128px;-webkit-text-stroke:3px #b3261a">चलो गोड्डा</b></div>'],
  coin: [512, 512, '<div style="background:#000;color:#fff;height:100%;display:grid;place-items:center;align-content:center;font:700 250px/0.95 Arial"><span>₹</span><span style="font-size:130px">१०</span></div>'],
};

const port = 5197;
const server = spawn('node', [fileURLToPath(new URL('../play.mjs', import.meta.url)), '--no-open'], { env: { ...process.env, PORT: String(port) }, stdio: 'pipe' });
await new Promise((ok) => server.stdout.once('data', ok));
const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH ?? '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--disable-speech-api'] });
try {
  for (const [name, [width, height, html]] of Object.entries(LABELS)) {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.setContent(`<body style='margin:0;height:100vh;font-family:${FONT}'>${html}</body>`);
    await page.screenshot({ path: `${out}${name}.png` });
    await page.close();
  }
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.waitForFunction(() => window.godda, null, { timeout: 60000 });
  await page.click('#play');
  await page.waitForTimeout(400);
  await page.keyboard.press('m');
  await page.addStyleTag({ content: '#hud, #maphint { visibility: hidden }' });
  for (let i = 0; i < 4; i++) { await page.mouse.move(600, 450); await page.mouse.wheel(0, -240); await page.waitForTimeout(80); }
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}map.jpg`, quality: 88 });
} finally {
  await browser.close();
  server.kill();
}
