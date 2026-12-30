import type * as THREE from 'three';
import type { City } from './city';
import type { Human, Look, VehicleKind } from './models';
import type { Room, Rooms } from './rooms';
import type { World } from './world';

/** Something the player can do at a spot with E. Coordinates are world metres. */
export interface Use { x: number; z: number; y?: number; r: number; en: string; hi: string; when?: () => boolean; /** Also offered while driving. */ riding?: boolean; run: () => void | Promise<void> }
/** A closed gate: street traffic and walkers wait in front of it while on is true. */
export interface Stop { x: number; z: number; r: number; on: boolean }
/** One line of a list. pic is a name and a model for its picture. */
export interface Choice { en: string; hi: string; price?: number; off?: boolean; pic?: [name: string, make: () => THREE.Object3D] }
/** A kind of thing the player can own. Clothes carry the look they change; food the energy it gives. */
export interface Thing { en: string; hi: string; kind: 'food' | 'cloth' | 'keepsake' | 'paper' | 'gadget'; energy?: number; look?: Partial<Look>; color?: string }
export interface Vehicle { kind: VehicleKind; mesh: THREE.Object3D; x: number; z: number; h: number; v: number; ai: unknown; driver: Human | null; en?: string; hi?: string }

/** Something that carries the player, such as a train seat. E runs leave. */
export interface Carrier { en: string; hi: string; seated?: boolean; dist?: number; pose: () => { x: number; y: number; z: number; h: number }; leave: () => void }
export interface Me { x: number; y: number; z: number; h: number; v: number; human: Human; ride: Vehicle | null; room: Room | null; carrier: Carrier | null }

/** Directs a short scene. Points are room coordinates while the player is in a room, world metres otherwise. */
export interface Stage {
  wait: (secs: number) => Promise<void>;
  /** Calls fn every frame with 0 to 1. */
  tween: (secs: number, fn: (t: number) => void) => Promise<void>;
  /** Walks in a straight line. Keep the way clear: this does not avoid furniture. */
  go: (who: Human | 'me', x: number, z: number, speed?: number) => Promise<void>;
  face: (who: Human | 'me', x: number, z: number) => Promise<void>;
}

/** A part of the game. update runs every frame, slow about twice a second. */
export interface Feature { update?: (dt: number) => void; slow?: () => void }
export type Install = (play: Play) => Feature | void;

export interface Play {
  readonly world: World;
  readonly city: City;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly rooms: Rooms;
  readonly me: Me;
  readonly uses: Set<Use>;
  readonly stops: Set<Stop>;
  /** Ground that is taken, such as a market stall's: parked vehicles and poles keep off it. Add yours while installing. */
  readonly claims: { x: number; z: number; r: number }[];
  /** Everything on wheels, parked or driving. */
  readonly vehicles: readonly Vehicle[];
  /** Seconds of play so far. */
  readonly time: number;
  /** 0 to 24. One game hour lasts two and a half minutes. */
  readonly hour: number;
  /** Whole days since the save began; day 0 is a Monday. */
  readonly day: number;
  /** Moves the clock on, over midnight if need be. */
  skip: (hours: number) => void;
  /** Where the camera looks. idle counts the seconds since it was last turned. */
  readonly cam: { yaw: number; pitch: number; dist: number; idle: number };
  /** 0 at night, 1 in daylight. */
  readonly light: number;
  readonly money: number;
  /** 0 to 100. Falls slowly; below 15 the player cannot run. */
  readonly energy: number;
  /** Ids of the real places the player has been to. */
  readonly found: readonly number[];
  feed: (points: number) => void;
  /** Every thing in the game by id. Add yours while installing; only ids and counts are saved. */
  readonly goods: Map<string, Thing>;
  readonly bag: { id: string; n: number }[];
  give: (id: string, n?: number) => void;
  /** Takes things out of the bag; false when there are not enough. */
  take: (id: string, n?: number) => boolean;
  /** Ids of the clothes the player has on. */
  readonly worn: string[];
  /** Puts on or takes off clothes the player owns; a new one replaces those that change the same parts. */
  wear: (id: string) => void;
  /** True while a scene or a menu holds the player still. */
  readonly busy: boolean;
  /** Sound output, or null before the first click. Connect to the given node. */
  readonly audio: { ctx: AudioContext; out: GainNode } | null;
  /** A line on screen: English and Hindi. */
  say: (en: string, hi: string) => void;
  /** Reads a line aloud with a voice installed on this computer; silent when there is none. */
  speak: (text: string, lang?: 'hi-IN' | 'en-IN') => void;
  tone: (freqs: number[], secs: number, vol?: number, type?: OscillatorType) => void;
  /** A burst of filtered noise: shutters, steam, frying, brakes. */
  noise: (freq: number, secs: number, vol?: number) => void;
  /** Lets the player pick from a list. Gives the index, or -1 when they walk away. */
  menu: (en: string, hi: string, items: Choice[]) => Promise<number>;
  /** Plays a scene with the player held still. Any key hurries it. Ignored while another scene runs. */
  act: (run: (stage: Stage) => Promise<void>) => Promise<void>;
  /** Takes money, or says it is not enough and gives false. */
  pay: (rupees: number) => boolean;
  earn: (rupees: number) => void;
  /** Saved data of one feature. read must check everything, since a saved file can be damaged. Change the object and it is saved. */
  state: <T extends object>(name: string, read: (raw: unknown) => T) => T;
  /** An element inside the screen overlay, made on first use. */
  panel: (id: string) => HTMLElement;
  /** Runs when a key is pressed during play. Taken: WASD, arrows, Shift, Space, B, C, E, F, H, M, N, T, V, X. */
  key: (code: string, run: () => void) => void;
  addVehicle: (kind: VehicleKind, x: number, z: number, h: number, mesh?: THREE.Object3D) => Vehicle;
  removeVehicle: (v: Vehicle) => void;
  /** Draws the way to a point on the maps, or clears it. */
  guide: (to: { x: number; z: number } | null) => void;
}

/** Reads a number from saved data and keeps it inside limits. */
export function num(v: unknown, fallback: number, lo: number, hi: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback;
}
export const obj = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
export const list = (v: unknown, max: number): unknown[] => (Array.isArray(v) ? v.slice(0, max) : []);
