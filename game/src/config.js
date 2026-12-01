// Taman Embun — every tuning number, crop, season, colour and layout constant
// in one place. The playfield is a fixed 1280x720 logical area; the renderer
// scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Real seconds in one in-game day. */
export const DAY_SECONDS = 30;

/** Days in one season, seasons in one year. */
export const DAYS_PER_SEASON = 5;
export const SEASONS_PER_YEAR = 4;
export const DAYS_PER_YEAR = DAYS_PER_SEASON * SEASONS_PER_YEAR;

export const START_COINS = 30;
export const START_SEEDS = { wortel: 3, tomat: 2, labu: 1, bunga: 2 };

/** A ripe crop left unharvested this many days withers. */
export const WITHER_AFTER_DAYS = 2;

/** How much progress a pest eats per day while it sits on a crop. */
export const PEST_EAT_PER_DAY = 0.14;

/** Score = coins earned from sales + this many points per harvest. */
export const POINTS_PER_HARVEST = 5;

/** Rating cut-offs on the final score: 5 stars at 900, then 650 / 400 / 200. */
export const RATING_CUTS = [900, 650, 400, 200];

export const CROPS = {
  wortel: {
    id: 'wortel', name: 'Wortel', seedPrice: 4, ripenDays: 2, sellPrice: 12,
    bonusSeason: null, bonus: 1, top: '#3f9e4d', root: '#e8822e',
  },
  tomat: {
    id: 'tomat', name: 'Tomat', seedPrice: 8, ripenDays: 3, sellPrice: 25,
    bonusSeason: null, bonus: 1, top: '#2f7d32', fruit: '#d9382b',
  },
  labu: {
    id: 'labu', name: 'Labu', seedPrice: 12, ripenDays: 4, sellPrice: 45,
    bonusSeason: 'gugur', bonus: 1.5, top: '#4a7c2f', fruit: '#ef8f1f',
  },
  bunga: {
    id: 'bunga', name: 'Bunga', seedPrice: 6, ripenDays: 2, sellPrice: 18,
    bonusSeason: 'panas', bonus: 1.5, top: '#2f7d32', fruit: '#f7c948',
  },
};
export const CROP_ORDER = ['wortel', 'tomat', 'labu', 'bunga'];

export const SEASONS = [
  { id: 'semi', name: 'Semi', mult: 1.25, rainChance: 0.3, dryPerDay: 100, sky: '#a8dcb4', ground: '#8fce7e' },
  { id: 'panas', name: 'Panas', mult: 1.0, rainChance: 0.25, dryPerDay: 200, sky: '#ffe9a8', ground: '#a5c96a' },
  { id: 'gugur', name: 'Gugur', mult: 0.85, rainChance: 0.2, dryPerDay: 110, sky: '#f6c98f', ground: '#c98f4e' },
  { id: 'dingin', name: 'Dingin', mult: 0, rainChance: 0.1, dryPerDay: 60, sky: '#d7e6f2', ground: '#e8eef2' },
];

/** The eight tools, in toolbar order, with their number keys. */
export const TOOLS = [
  { id: 'cangkul', name: 'Cangkul', key: '1' },
  { id: 'siram', name: 'Siram', key: '2' },
  { id: 'wortel', name: 'Wortel', key: '3', crop: 'wortel' },
  { id: 'tomat', name: 'Tomat', key: '4', crop: 'tomat' },
  { id: 'labu', name: 'Labu', key: '5', crop: 'labu' },
  { id: 'bunga', name: 'Bunga', key: '6', crop: 'bunga' },
  { id: 'panen', name: 'Panen', key: '7' },
  { id: 'sekop', name: 'Sekop', key: '8' },
];

export const LAYOUT = {
  topBar: { height: 64 },
  dayBar: { x: 82, y: 72, width: 1116, height: 6 },
  garden: { x: 82, y: 84, cols: 6, rows: 4, bedWidth: 176, bedHeight: 92, gap: 12 },
  toolbar: { x: 82, y: 506, slotWidth: 132, slotHeight: 66, gap: 8 },
  inventory: { x: 82, y: 582, width: 1116, height: 68 },
  hintY: 676,
  shortcutsY: 700,
};

export const PALETTE = {
  cream: '#fdf6e3',
  panel: '#fffaf0',
  ink: '#3a2c1c',
  muted: '#7a6a55',
  soilDry: '#d9c39a',
  soilTilled: '#6b4a2f',
  soilWet: '#4a2f1c',
  leaf: '#3f9e4d',
  water: '#3d9bd6',
  gold: '#f2c94c',
  red: '#d9382b',
  green: '#2e7d32',
  button: '#43a047',
  buttonDark: '#2e7d32',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'taman-embun.best';
