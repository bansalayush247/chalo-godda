import type { Install, Play } from '../play';
import { dusk, House, type Frame } from './frame';
import { collegeGate } from './college';
import { church, eidgah, gayatri, shrines } from './extras';
import { clear, muller, shivganga } from './grounds';
import { jail } from './jail';
import { jama } from './mosque';
import { court, oldCollectorate, postOffice, thana } from './offices';
import { badiDurga, ratneshwar, vaishnavi } from './temples';

const PLACES: ((play: Play) => Frame[])[] = [vaishnavi, ratneshwar, badiDurga, jama, collegeGate, muller, shivganga, jail, court, oldCollectorate, postOffice, thana, church, gayatri, eidgah, shrines];

export const heritage: Install = (play) => {
  const frames: Frame[] = [];
  const queue = [...PLACES];
  let near: Frame[] = [];
  const gap = (f: Frame): number => Math.hypot(f.x - play.me.x, f.z - play.me.z);
  return {
    update: (dt) => {
      const next = queue.shift();
      if (next) {
        try { frames.push(...next(play)); } catch (e) { console.error(e); }
        if (!queue.length) clear(play, frames);
      }
      for (const f of near) {
        const d = gap(f);
        f.live(d < 120 && play.me.room === null, dt);
        if (d > 90) continue;
        if (f instanceof House) f.swing(dt);
        for (const t of f.ticks) t(dt);
      }
    },
    slow: () => {
      dusk(play.light);
      const dark = play.light < 0.4;
      frames.forEach((f) => f.shine(dark && gap(f) < 900, play.time));
      const now = frames.filter((f) => gap(f) < 130);
      near.forEach((f) => { if (!now.includes(f)) f.live(false, 0); });
      near = now;
    },
  };
};
