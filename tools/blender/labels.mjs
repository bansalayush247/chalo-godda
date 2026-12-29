// Draws the lettering and the town map that the Blender models wear: node tools/blender/labels.mjs [name ...] (build the game first).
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
const PACKS = [['चिप्स', '#d9362b', '#ffe14a'], ['नमकीन', '#1f8a4c', '#fff6c9'], ['टॉफ़ी', '#e0408a', '#ffffff'], ['सौंफ', '#f0c419', '#7d1512'], ['बिस्कुट', '#1d57a8', '#ffe9a0'], ['मूंगफली', '#e07b1f', '#ffffff'], ['मसाला', '#7a1d6d', '#ffd23c'], ['चाय', '#8f2418', '#ffe9a8']];
const packet = ([text, back, ink], i) => `<b style="display:grid;place-items:center;color:${ink};font-size:50px;line-height:1;text-shadow:2px 2px 0 #0006;background:radial-gradient(circle at 50% 74%,${ink} 0 34px,#0000 35px),repeating-conic-gradient(from ${i * 9}deg at 50% 74%,${back} 0 11deg,color-mix(in srgb,${back} 72%,#fff) 11deg 22deg);border-block:14px solid ${ink}"><span style="margin-bottom:70px">${text}</span></b>`;
const bill = ([text, more, back, ink]) => `<div style="background:${back};color:${ink};display:grid;place-items:center;align-content:center;gap:10px;font-size:54px;line-height:1.05;text-align:center;border:7px double ${ink};box-sizing:border-box"><b>${text}</b><span style="font-size:28px">${more}</span></div>`;
const POSTERS = [['टेंट हाउस', 'शादी-ब्याह का सामान', '#f3d23a', '#a31d17'], ['कोचिंग', 'दसवीं • बारहवीं', '#fbf7ea', '#1a3f94'], ['मेला', 'झूला • सर्कस • जादू', '#d8412f', '#fff3b0'], ['कुश्ती दंगल', 'सब आइए', '#f6efdc', '#8c1d18'], ['रक्तदान', 'जीवनदान', '#ffffff', '#c01f1f'], ['सिलाई मशीन', 'मरम्मत होती है', '#bfe0c8', '#174c2c']];
const TRADES = [['चाय नाश्ता', '#8c1d18', '#ffe9a0'], ['पान', '#1f6b3f', '#ffd83c'], ['गोलगप्पा चाट', '#b3201a', '#ffe14a'], ['लिट्टी चोखा', '#f0c22e', '#7d1512'], ['ताज़ा फल', '#1f7a43', '#ffffff'], ['ठंडा पानी', '#1d57a8', '#ffffff']];
const LABELS = {
  packs: [1024, 512, `<div style="height:100%;display:grid;grid-template:repeat(2,1fr)/repeat(4,1fr)">${PACKS.map(packet).join('')}</div>`],
  posters: [768, 768, `<div style="height:100%;display:grid;grid-template:repeat(2,1fr)/repeat(3,1fr)">${POSTERS.map(bill).join('')}</div>`],
  trades: [1024, 384, `<div style="height:100%;display:grid;grid-template:repeat(3,1fr)/repeat(2,1fr)">${TRADES.map(([t, b, i]) => `<b style="background:${b};color:${i};display:grid;place-items:center;font-size:74px;line-height:1;border:6px solid ${i};box-sizing:border-box">${t}</b>`).join('')}</div>`],
  news: [512, 512, `<div style="background:#d9d3c2;color:#3a3732;height:100%;padding:14px;box-sizing:border-box;font-size:11px;line-height:1.15;columns:4;column-gap:9px;overflow:hidden;column-fill:auto">${Array.from({ length: 30 }, (_, i) => `<b style="font-size:${i % 4 ? 15 : 26}px">${['समाचार', 'खेती बारी', 'मौसम', 'बाज़ार भाव', 'खेल'][i % 5]}</b><br>${'गाँव शहर बाज़ार सड़क पानी बिजली किसान स्कूल '.repeat(4)}<br>`).join('')}</div>`],
  numbers: [512, 128, '<div style="background:#e6e3d8;color:#17150f;height:100%;display:flex;justify-content:space-around;align-items:center;font:700 74px Arial"><span>14</span><span>27</span><span>38</span></div>'],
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

const only = process.argv.slice(2);
const port = 5197;
const server = spawn('node', [fileURLToPath(new URL('../play.mjs', import.meta.url)), '--no-open'], { env: { ...process.env, PORT: String(port) }, stdio: 'pipe' });
await new Promise((ok) => server.stdout.once('data', ok));
const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH ?? '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--disable-speech-api'] });
try {
  for (const [name, [width, height, html]] of Object.entries(LABELS)) {
    if (only.length && !only.includes(name)) continue;
    const page = await browser.newPage({ viewport: { width, height } });
    await page.setContent(`<body style='margin:0;height:100vh;font-family:${FONT}'>${html}</body>`);
    await page.screenshot({ path: `${out}${name}.png` });
    await page.close();
  }
  if (!only.length || only.includes('map')) await map();
} finally {
  await browser.close();
  server.kill();
}

async function map() {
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
}
