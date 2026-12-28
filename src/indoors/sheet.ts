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
  box.style.cssText = `position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) rotate(${news ? -0.6 : 0.8}deg);width:min(${news ? 660 : 420}px,72vw);max-height:78vh;overflow:hidden;padding:22px 28px;background:${news ? '#ece5d3' : '#fbf3da'};color:#1d1712;text-shadow:none;box-shadow:0 12px 40px #0009;border-radius:3px`;
  const body = document.createElement('div');
  body.style.cssText = news ? 'columns:2;column-gap:24px' : '';
  for (const [hi, en] of rows) {
    const p = line('p', hi, 'margin:0 0 12px;font-size:17px;font-weight:600;line-height:1.35;break-inside:avoid');
    p.append(line('small', en, 'display:block;font-size:14px;font-weight:400;color:#4d4438'));
    body.append(p);
  }
  box.replaceChildren(line('h2', head, `margin:0 0 12px;padding-bottom:8px;font-size:${news ? 30 : 22}px;border-bottom:2px solid #1d1712`), body);
  box.hidden = false;
  return () => { box.hidden = true; box.replaceChildren(); };
}
/** Darkens the screen for sleep: 0 is clear, 1 is black. */
export function dim(play: Play, v: number): void {
  const box = play.panel('indoors-night');
  box.style.cssText = `position:fixed;inset:0;background:#0a0c16;opacity:${v.toFixed(2)};z-index:-1`;
  box.hidden = v <= 0;
}
