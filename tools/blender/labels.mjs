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
/** Word, small print, paper, ink, second colour, drawing: general words only, never the name of a maker. */
const WARES = [
  ['चाय पत्ती', 'कड़क • 250 g', '#8f1f18', '#ffe9a8', '#d9a32e', 'sun'], ['बिस्कुट', 'दूध और गेहूँ', '#e8b93a', '#7a1712', '#fff3cf', 'dots'], ['साबुन', 'नीम • 100 g', '#e9f2ea', '#1f6b3f', '#7fb98c', 'wave'], ['अगरबत्ती', 'चंदन', '#5b1c4a', '#ffd98a', '#a8437f', 'sun'], ['माचिस', '50 तीली', '#c9291f', '#fff1c9', '#1d2f6f', 'rays'], ['दूध पाउडर', '500 g', '#f4f6f8', '#1d57a8', '#7fb2e0', 'wave'], ['नूडल्स', 'दो मिनट', '#f0c419', '#b3201a', '#ffffff', 'rays'], ['कस्टर्ड', 'वनीला', '#f7e7b0', '#a8431f', '#e8a33a', 'dots'],
  ['आटा', 'शुद्ध गेहूँ • 5 kg', '#f3ead2', '#9c2a1c', '#d9a32e', 'sun'], ['नमक', 'आयोडीन युक्त', '#f4f8fb', '#1d4fa0', '#5fa0d8', 'wave'], ['चीनी', '1 kg', '#fbfbf7', '#b3201a', '#f0a8b0', 'dots'], ['डिटर्जेंट', 'नीला पाउडर', '#1f63b8', '#ffffff', '#f2c829', 'rays'], ['गरम मसाला', '100 g', '#7a1712', '#ffd23c', '#c2571c', 'sun'], ['हल्दी', 'पिसी हुई', '#f0b51f', '#7a1712', '#fff0b8', 'dots'], ['अरहर दाल', '1 kg', '#2f7a3d', '#fff6c9', '#e0b83a', 'wave'], ['सूजी', '500 g', '#e07b1f', '#ffffff', '#ffd98a', 'rays'],
  ['TABLETS', '10 x 10', '#f7f9fa', '#1d57a8', '#1d57a8', 'band'], ['CAPSULES', '10 x 10', '#f9f7f4', '#b3201a', '#d9302a', 'band'], ['SYRUP', '100 ml', '#f6f4ef', '#7a3a1e', '#d9852a', 'band'], ['OINTMENT', '20 g', '#f3f8f4', '#1f7a43', '#2f9a58', 'band'], ['ORS', 'ORANGE', '#fbeee0', '#c2571c', '#f08a2a', 'band'], ['DROPS', '10 ml', '#f1f6fa', '#4a2f8a', '#7a5fc0', 'band'], ['COTTON', '100 g', '#eaf4fb', '#1d6a9a', '#5fb0d8', 'band'], ['BANDAGE', '6 cm', '#fdf6ec', '#8c1d18', '#c94a3a', 'band'],
  ['सरसों तेल', 'कच्ची घानी • 1 L', '#f2c21f', '#8c1d18', '#2f7a3d', 'sun'], ['गुलाब शरबत', '750 ml', '#fbe3e6', '#a81f3a', '#d9536a', 'dots'], ['शैम्पू', '200 ml', '#2a2a5a', '#e8e4ff', '#8a7fd8', 'wave'], ['आम अचार', '500 g', '#fff0b8', '#7a3a10', '#d98a1f', 'dots'], ['फ़िनाइल', '1 L', '#f4fbf6', '#15753f', '#3faf6a', 'rays'], ['PAINT', '1 L', '#f4f1ea', '#23262a', '#d9302a', 'rays'], ['शुद्ध घी', '500 g', '#d9a32e', '#6d1410', '#fff0b8', 'sun'], ['GREASE', '500 g', '#d9302a', '#ffffff', '#23262a', 'band'],
  ['जूते', 'SIZE 8', '#c9a878', '#4a2a16', '#8c5a34', 'band'], ['चप्पल', 'SIZE 7', '#d9302a', '#ffffff', '#23262a', 'band'], ['MOBILE', 'DUAL SIM', '#f7f7f7', '#23262a', '#2d8ad8', 'wave'], ['EARPHONES', '3.5 mm', '#23262a', '#f7f7f7', '#d9302a', 'rays'], ['LED 9W', 'सफ़ेद रोशनी', '#1f6fb0', '#ffe04a', '#ffffff', 'rays'], ['सीलिंग फ़ैन', '1200 mm', '#e8dcc0', '#1d3f7a', '#c2571c', 'rays'], ['खिलौना', 'उम्र 3+', '#e0408a', '#fff27a', '#2dafb0', 'dots'], ['नाज़ुक सामान', '↑ ऊपर ↑', '#c39a64', '#4a2f16', '#4a2f16', 'none'],
  ['गणित', 'कक्षा 10', '#1f5f9a', '#ffffff', '#f2c829', 'band'], ['विज्ञान', 'कक्षा 9', '#2f8a4a', '#ffffff', '#d8f0a0', 'dots'], ['हिन्दी', 'कक्षा 8', '#c9402a', '#fff3cf', '#f0b51f', 'sun'], ['ENGLISH', 'CLASS 7', '#6d2f7a', '#ffffff', '#e08ac0', 'wave'], ['इतिहास', 'कक्षा 10', '#a8682a', '#fff3cf', '#5a2e12', 'band'], ['भूगोल', 'कक्षा 9', '#2a8a9a', '#ffffff', '#bfe8d0', 'dots'], ['संस्कृत', 'कक्षा 8', '#e8a02a', '#6d1410', '#fff0c0', 'sun'], ['अभ्यास पुस्तिका', '172 पृष्ठ', '#e9e4d2', '#23407a', '#c9402a', 'band'],
];
const DRAWN = {
  sun: (c) => `radial-gradient(circle at 50% 76%,${c} 0 38px,#0000 39px)`,
  rays: (c) => `repeating-conic-gradient(from 5deg at 50% 78%,${c}55 0 10deg,#0000 10deg 20deg)`,
  dots: (c) => `radial-gradient(circle,${c} 0 9px,#0000 10px) 0 60%/42px 42px`,
  wave: (c) => `radial-gradient(140% 60% at 30% 108%,${c} 0 60%,#0000 61%)`,
  band: (c) => `linear-gradient(#0000 0 70%,${c} 70% 84%,#0000 84%)`,
  none: () => 'none',
};
const ware = ([word, more, back, ink, second, kind]) => `<div style="background:${DRAWN[kind](second)},${back};color:${ink};display:flex;flex-direction:column;align-items:center;gap:8px;padding-top:44px;box-sizing:border-box;overflow:hidden;text-align:center;border-top:12px solid ${second}"><b style="font-size:${word.length > 8 ? 38 : word.length > 6 ? 44 : 58}px;line-height:1.1;white-space:nowrap">${word}</b><span style="font-size:23px;font-weight:600;white-space:nowrap">${more}</span></div>`;
/** Calendars: a month over a painted landscape. */
const MONTHS = [['जनवरी', '#f0a04a', '#f7dca0', '#7a5a3a', '#b3201a'], ['फ़रवरी', '#7fb4d8', '#e6f0f4', '#3f7a4a', '#1d4fa0'], ['मार्च', '#e88a7a', '#fbe0c0', '#5a4a7a', '#7a1712'], ['अप्रैल', '#8ac0b0', '#f4f0d0', '#2f6a5a', '#1f6b3f']];
const month = ([name, high, low, hill, ink], i) => `<div style="background:#fbf8ee;display:grid;grid-template-rows:200px auto;font-family:inherit"><svg viewBox="0 0 256 200" width="256" height="200"><defs><linearGradient id="g${i}" x2="0" y2="1"><stop stop-color="${high}"/><stop offset=".7" stop-color="${low}"/></linearGradient></defs><rect width="256" height="200" fill="url(#g${i})"/><circle cx="${70 + i * 38}" cy="92" r="24" fill="#fff6d8"/><path d="M0 130 Q60 ${70 + i * 9} 120 122 T256 104 V200 H0Z" fill="${hill}" opacity=".55"/><path d="M0 150 Q80 118 150 146 T256 138 V200 H0Z" fill="${hill}"/><path d="M96 200 Q140 172 120 158 Q134 160 164 200Z" fill="${low}" opacity=".9"/><path d="M${200 - i * 12} 150 v-34 q-26 -6 -18 -24 q18 -20 36 0 q10 18 -14 24 v34z" fill="#26331f"/></svg><div style="padding:6px 10px;color:#2a2622;text-align:center"><b style="color:${ink};font-size:30px;line-height:1.1">${name}</b><div style="display:grid;grid-template-columns:repeat(7,1fr);font:600 16px/21px Arial">${Array.from({ length: 31 }, (_, d) => `<span style="color:${(d + i * 3) % 7 ? '#2a2622' : '#c01f1f'}">${d + 1}</span>`).join('')}</div></div></div>`;
const APPS = ['#e2483a', '#2f8f4e', '#2d6fd0', '#f0b429', '#7a45c0', '#20a0a8', '#e8772a', '#4a5560'];
const apps = (n, from) => Array.from({ length: n }, (_, i) => `<i style="background:${APPS[(i * 3 + from) % 8]};border-radius:13px;display:grid;place-items:center"><i style="width:${i % 2 ? 20 : 24}px;height:${i % 3 ? 20 : 12}px;background:#fff;border-radius:${i % 2 ? 50 : 4}px"></i></i>`).join('');
const bar = (ink) => `<div style="display:flex;justify-content:space-between;font:600 15px Arial;color:${ink};padding:9px 16px 0"><span>10:24</span><span>4G ▮</span></div>`;
/** What phones show: a lock screen, a page of apps, messages, a film. */
const SCREENS = [
  `<div style="background:linear-gradient(#f3a45c,#c2486a 52%,#3a2458);color:#fff;text-align:center">${bar('#fff')}<div style="font:300 66px Arial;margin-top:54px">10:24</div><div style="font-size:19px">बुधवार, 30 दिसंबर</div><svg width="256" height="260" style="margin-top:80px"><path d="M0 120 70 40 130 110 190 60 256 130V260H0z" fill="#2a1c44"/><path d="M0 180 90 120 256 190V260H0z" fill="#1a1230"/></svg></div>`,
  `<div style="background:linear-gradient(160deg,#1d4e89,#3aa0b8 70%,#a8dcc8)">${bar('#fff')}<div style="background:#fffd;border-radius:22px;margin:22px 16px 26px;height:38px"></div><div style="display:grid;grid-template-columns:repeat(4,42px);grid-auto-rows:42px;gap:20px 15px;justify-content:center;font-style:normal">${apps(20, 0)}</div><div style="background:#fff4;border-radius:20px;margin:34px 10px 0;padding:11px 0;display:grid;grid-template-columns:repeat(4,42px);grid-auto-rows:42px;gap:15px;justify-content:center">${apps(4, 5)}</div></div>`,
  `<div style="background:#f7f8f6"><div style="background:#1f7a5a;height:88px">${bar('#fff')}<div style="color:#fff;font-size:23px;padding:12px 16px">संदेश</div></div>${['माँ', 'राजू', 'दुकान', 'सीमा', 'मास्टर जी', 'भैया', 'अनिल'].map((n, i) => `<div style="display:flex;gap:12px;align-items:center;padding:10px 14px;height:42px;border-bottom:1px solid #dde"><i style="width:40px;height:40px;border-radius:50%;background:${APPS[(i * 5) % 8]}"></i><span style="font-size:18px;color:#222">${n}<i style="display:block;width:${90 + ((i * 37) % 50)}px;height:6px;border-radius:3px;background:#b8c0bc;margin-top:7px"></i></span></div>`).join('')}</div>`,
  `<div style="background:#101216">${bar('#fff')}<svg width="256" height="150" viewBox="0 0 256 150" style="margin-top:14px;display:block"><rect width="256" height="150" fill="#6fb0e0"/><circle cx="196" cy="38" r="17" fill="#ffe9a0"/><path d="M0 92 60 52 120 88 180 60 256 96V150H0z" fill="#4a7a5a"/><path d="M0 110H256V150H0z" fill="#d8b84a"/><path d="M112 58 152 78 112 98z" fill="#fff"/></svg><i style="display:block;width:150px;height:5px;background:#e2362a"></i>${[0, 1, 2].map((i) => `<div style="display:flex;gap:10px;padding:14px 12px 0"><i style="width:104px;height:64px;border-radius:6px;background:linear-gradient(${APPS[i * 2 + 1]},${APPS[i + 4]})"></i><span><i style="display:block;width:98px;height:9px;background:#d8dce0;margin-top:9px"></i><i style="display:block;width:66px;height:7px;background:#7a8088;margin-top:9px"></i></span></div>`).join('')}</div>`,
];
const LABELS = {
  screens: [1024, 548, `<div style="height:100%;display:grid;grid-template:548px/repeat(4,256px);overflow:hidden">${SCREENS.join('')}</div>`],
  calendars: [1024, 384, `<div style="height:100%;display:grid;grid-template-columns:repeat(4,256px)">${MONTHS.map(month).join('')}</div>`],
  wares: [2048, 1536, `<div style="height:100%;display:grid;grid-template:repeat(6,1fr)/repeat(8,256px)">${WARES.map(ware).join('')}</div>`],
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
