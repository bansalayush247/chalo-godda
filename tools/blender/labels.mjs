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
const SIGNS = [['किराना स्टोर', '#c43d2f', '#fff3cf'], ['मोबाइल रिपेयरिंग', '#174c93', '#ffffff'], ['वस्त्रालय', '#f0c22e', '#7d1512'], ['मेडिकल हॉल', '#ffffff', '#15753f'], ['जूता चप्पल', '#7a1f4d', '#ffe9b0'], ['बर्तन भंडार', '#e9dcc0', '#8c1d18'], ['इलेक्ट्रिक वर्क्स', '#f2b41f', '#1a1a1a'], ['टेलर्स', '#2d6f7e', '#ffffff'], ['खाद बीज', '#2d7f3e', '#fff6d0'], ['हार्डवेयर', '#22262c', '#ffc53a'], ['मिष्ठान्न भंडार', '#d9542b', '#fff4dc'], ['फोटो स्टेट', '#f4f1e6', '#1f4aa0'], ['जेनरल स्टोर', '#1f6fb0', '#ffe04a'], ['आभूषण', '#6d1420', '#f3cf6b'], ['साइकिल पार्ट्स', '#dfe7ea', '#b3231c'], ['ब्यूटी पार्लर', '#d6457f', '#ffffff'], ['कोचिंग सेंटर', '#f6e27a', '#19306b'], ['चाय नाश्ता', '#8a4a20', '#fff0cc'], ['स्टेशनरी', '#3b3f94', '#ffffff'], ['फर्नीचर हाउस', '#efe3c8', '#5a2e12'], ['पान भंडार', '#1f7a43', '#fff27a'], ['सीमेंट छड़', '#c9cdd0', '#a3201a'], ['सैलून', '#1c3550', '#f7d7d0'], ['आटा चक्की', '#f3ead2', '#2b6b3a']];
const board = ([text, back, ink]) => `<b style="background:${back};color:${ink};display:grid;place-items:center;font-size:${text.length > 13 ? 50 : 58}px;line-height:1;white-space:nowrap;border:5px solid ${ink};box-sizing:border-box">${text}</b>`;
const LABELS = {
  signs: [1536, 512, `<div style="height:100%;display:grid;grid-template:repeat(6,1fr)/repeat(4,1fr)">${SIGNS.map(board).join('')}</div>`],
  dial: [512, 512, `<svg width="512" height="512" fill="#1b1d22" font-family='${FONT}'><rect width="512" height="512" fill="#f3ecd8"/>${ticks}${numerals}<text x="256" y="348" text-anchor="middle" font-size="24" fill="#8d2a1a">गोड्डा</text></svg>`],
  chowk: [1024, 144, `<div style="background:#232a4c;color:#f4f1e6;height:100%;display:flex;gap:44px;align-items:center;justify-content:center"><b style="font-size:84px">कारगिल चौक</b><b style="font-size:46px">KARGIL CHOWK</b></div>`],
  plate: [512, 128, '<div style="background:#1f7a43;color:#fbfaf0;height:100%;display:grid;place-items:center;font:700 80px Arial;border:7px solid #fbfaf0;letter-spacing:5px">JH 17</div>'],
  toto: [1024, 200, '<div style="background:#174c93;color:#ffd23c;height:100%;display:grid;place-items:center"><b style="font-size:128px;-webkit-text-stroke:3px #b3261a">चलो गोड्डा</b></div>'],
  horn: [1024, 160, '<div style="background:#f2b91f;color:#b3201a;height:100%;display:flex;justify-content:space-between;align-items:center;padding:0 34px;box-sizing:border-box;border:9px solid #1f6b3f;font:800 86px Arial"><span>HORN</span><span style="font-size:60px;color:#174c93">OK</span><span>PLEASE</span></div>'],
  goods: [1024, 220, '<div style="background:#c2571c;color:#ffe9a8;height:100%;display:flex;justify-content:space-around;align-items:center;font-size:100px;border:12px double #ffd23c;box-sizing:border-box"><b>✿</b><b>जय झारखंड</b><b>✿</b></div>'],
  route: [1024, 120, '<div style="background:#f6f1e0;color:#a3201a;height:100%;display:grid;place-items:center"><b style="font-size:80px">गोड्डा • पोड़ैयाहाट • दुमका</b></div>'],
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
