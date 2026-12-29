import type { Play } from '../play';

const line = (tag: string, text: string, css: string): HTMLElement => {
  const e = document.createElement(tag);
  e.textContent = text;
  e.style.cssText = css;
  return e;
};
/** Shows a printed page over the scene; gives the function that puts it away. */
export function sheet(play: Play, head: string, rows: [string, string][], kind: 'news' | 'letter'): () => void {
  const box = play.panel('indoors-sheet');
  const news = kind === 'news';
  box.style.cssText = `position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) rotate(${news ? -0.45 : 0.45}deg);width:min(${news ? 700 : 440}px,76vw);max-height:82vh;overflow:hidden;padding:22px 28px 16px;background:${news ? '#efe5cf' : '#faf0d6'};background-image:linear-gradient(180deg,rgba(178,56,28,0.06) 0,transparent 14%);color:#22160f;text-shadow:none;box-shadow:0 20px 52px rgba(18,10,5,0.62),inset 0 0 0 4px #f7eed6,inset 0 0 0 5px #8e6c3f;border:2px solid #2b1a11;border-radius:3px`;
  const mast = news ? line('div', 'गोड्डा समाचार · GODDA SAMACHAR', 'font-size:11px;font-weight:700;letter-spacing:0.14em;color:#8e2a17;border-bottom:1px solid #9c8664;padding-bottom:4px;margin-bottom:8px;text-align:center') : line('div', 'गोड्डा · OFFICIAL RECORD', 'display:inline-block;float:right;padding:3px 8px;border:2px solid #b2381c;color:#b2381c;font-size:10.5px;font-weight:700;letter-spacing:0.08em;transform:rotate(4deg)');
  const body = document.createElement('div');
  body.style.cssText = news ? 'columns:2;column-gap:26px;column-rule:1px solid #b7a483' : '';
  for (const [hi, en] of rows) {
    const p = line('p', hi, 'margin:0 0 11px;font-size:16.5px;font-weight:600;line-height:1.35;break-inside:avoid');
    p.append(line('small', en, 'display:block;font-size:13.5px;font-weight:400;color:#584535;margin-top:2px'));
    body.append(p);
  }
  const foot = line('div', 'आगे बढ़ने के लिए कोई कुंजी दबाएँ · Press any key to continue', 'margin-top:10px;padding-top:8px;border-top:1px dashed #b29d7b;font-size:12px;font-weight:600;color:#6b543c;text-align:right');
  const title = line('h2', head, `margin:0 0 14px;padding-bottom:8px;font-size:${news ? 26 : 20}px;color:#22160f;border-bottom:3px double #2b1a11`);
  box.replaceChildren(mast, title, body, foot);
  box.hidden = false;
  return () => { box.hidden = true; box.replaceChildren(); };
}
/** Darkens the screen for sleep: 0 is clear, 1 is black. */
export function dim(play: Play, v: number): void {
  const box = play.panel('indoors-night');
  box.style.cssText = `position:fixed;inset:0;background:#0a0c16;opacity:${v.toFixed(2)};z-index:-1`;
  box.hidden = v <= 0;
}
