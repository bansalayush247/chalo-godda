import type { Studio } from './pictures';
import type { Choice } from './play';

/** The list the player picks from: number keys, arrows, wheel, E or a click. */
export class Menu {
  private done: ((i: number) => void) | null = null;
  private items: Choice[] = [];
  private at = 0;
  private shots: (() => void)[] = [];
  constructor(private studio: Studio) {}

  /** Takes the next picture of an open list; one a frame keeps the game smooth. */
  update(): void {
    this.shots.shift()?.();
  }

  get open(): boolean {
    return this.done !== null;
  }

  ask(en: string, hi: string, items: Choice[]): Promise<number> {
    this.done?.(-1);
    this.items = items;
    this.at = Math.max(0, items.findIndex((i) => !i.off));
    const box = document.getElementById('menu') as HTMLElement;
    const line = (tag: string, text: string): HTMLElement => { const e = document.createElement(tag); e.textContent = text; return e; };
    const head = line('div', '');
    head.className = 'menu-head';
    const title = line('h2', hi);
    title.append(line('small', en));
    const close = line('button', '×') as HTMLButtonElement;
    close.type = 'button';
    close.className = 'menu-close';
    close.ariaLabel = 'Close menu';
    close.addEventListener('click', (e) => { e.stopPropagation(); this.finish(-1); });
    head.append(title, close);
    this.shots = [];
    const rows = items.map((it, i) => {
      const row = line('li', '');
      const name = line('span', it.hi);
      name.append(line('small', it.en));
      row.append(line('b', i < 9 ? String(i + 1) : ''));
      if (it.pic) {
        const [id, make] = it.pic;
        const pic = document.createElement('img');
        pic.alt = '';
        row.append(pic);
        this.shots.push(() => { pic.src = this.studio.of(id, make); });
      }
      row.append(name, line('em', it.price === undefined ? '' : `₹${it.price.toLocaleString('en-IN')}`));
      if (it.off) row.className = 'off';
      row.addEventListener('mousemove', () => { if (!document.pointerLockElement) this.mark(i); });
      row.addEventListener('click', (e) => { e.stopPropagation(); this.choose(i); });
      return row;
    });
    const ol = document.createElement('ol');
    ol.append(...rows);
    const foot = line('p', '');
    foot.append(line('span', '1–9 / ↑↓ चुनिए'), line('span', 'E लीजिए'), line('span', 'Q रहने दीजिए'));
    box.replaceChildren(head, ol, foot);
    box.hidden = false;
    this.mark(this.at);
    return new Promise((ok) => { this.done = ok; });
  }

  key(code: string): void {
    const digit = /^(?:Digit|Numpad)([1-9])$/.exec(code);
    if (digit) return this.choose(Number(digit[1]) - 1);
    if (code === 'ArrowDown' || code === 'KeyS') this.mark((this.at + 1) % this.items.length);
    if (code === 'ArrowUp' || code === 'KeyW') this.mark((this.at + this.items.length - 1) % this.items.length);
    if (code === 'KeyE' || code === 'Enter' || code === 'Space') this.choose(this.at);
    if (code === 'KeyQ' || code === 'Escape' || code === 'Backspace') this.finish(-1);
  }

  click(): void {
    if (this.open) this.choose(this.at);
  }

  private mark(i: number): void {
    this.at = i;
    document.querySelectorAll('#menu li').forEach((row, k) => { row.classList.toggle('on', k === i); if (k === i) row.scrollIntoView({ block: 'nearest' }); });
  }

  private choose(i: number): void {
    if (this.items[i] && !this.items[i].off) this.finish(i);
  }

  private finish(i: number): void {
    const done = this.done;
    this.done = null;
    this.shots = [];
    (document.getElementById('menu') as HTMLElement).hidden = true;
    done?.(i);
  }
}
