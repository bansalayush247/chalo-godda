import type { Install } from '../play';
import { collectorate, lobby } from './collectorate';
import { extras } from './extras';
import { hospital } from './hospital';
import { hotel, reception } from './hotel';
import { newHospital } from './newer';
import { Town } from './parts';
import { skyline } from './skyline';
import { station } from './station';
import { chowkTower, gantry } from './street';

/** The landmarks people in Godda know, built from photographs. One is set up per frame once every room type is known. */
export const civic: Install = (play) => {
  lobby(play);
  reception(play);
  const town = new Town(play);
  const queue = [chowkTower, station, collectorate, hospital, hotel, newHospital, gantry, ...skyline, ...extras];
  return {
    update: (dt) => { queue.shift()?.(town); town.update(dt); },
    slow: () => town.slow(),
  };
};
