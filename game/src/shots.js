// Taman Embun — the screenshot scenes behind ?shot=start|play|harvest|end.
// Each one plays the real rules forward from a fresh world for a fixed
// number of days, steered by a simple autopilot (till every bed, plant a
// rotating mix, keep the soil wet, harvest ripe crops, clear weeds and pests,
// top up seeds and sell), so each frame is what a real game looks like and
// the same seed always gives the same frame.
import { CROP_ORDER, CROPS, STEP } from './config.js';
import { seasonOf } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Crop planted on a bed, by bed index: labu and tomat pay best, wortel and bunga fill the gaps. */
const ROTATION = ['labu', 'tomat', 'wortel', 'bunga', 'labu', 'tomat'];

/** The autopilot looks at the garden this often, in simulated seconds. */
const PILOT_EVERY = 0.5;

const START_DAYS = 4;
const PLAY_DAYS = 7;
const HARVEST_DAYS = 12;
const END_DAYS = 20;

/** Centre of a middle bed, where the watering can hovers in play scenes. */
function middleBed(world) {
  const rect = world.plotRect(9);
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
}

function pilot(world, options) {
  const state = world.state;
  const season = seasonOf(state.day);
  // Top up seeds while the coins allow it; keep a small reserve.
  for (const id of CROP_ORDER) {
    while (state.seeds[id] < 6 && state.coins > CROPS[id].seedPrice + 20) {
      world.buySeed(id);
    }
  }
  for (let index = 0; index < state.plots.length; index += 1) {
    const plot = state.plots[index];
    if (!plot.tilled) {
      world.useTool('cangkul', index);
      continue;
    }
    if (plot.weed || plot.pest || (plot.crop && plot.crop.withered)) {
      world.useTool('sekop', index);
      continue;
    }
    if (plot.crop && plot.crop.progress >= 1 && !options.holdHarvest) {
      world.useTool('panen', index);
      continue;
    }
    if (!plot.crop) {
      const cropId = ROTATION[index % ROTATION.length];
      if (state.seeds[cropId] > 0) world.useTool(cropId, index);
      continue;
    }
    if (plot.moisture < 90 && season.id !== 'dingin') world.useTool('siram', index);
  }
}

/** Play `days` of game forward, piloting every half simulated second. */
function playDays(world, days, options) {
  const totalSteps = Math.round((days * 30) / STEP);
  const pilotSteps = Math.round(PILOT_EVERY / STEP);
  let lastDay = world.state.day;
  for (let step = 0; step < totalSteps; step += 1) {
    if (step % pilotSteps === 0) {
      const holdHarvest = options.holdHarvestFinalDay && world.state.day >= days;
      pilot(world, { holdHarvest });
    }
    world.step(STEP);
    if (world.state.day !== lastDay) {
      lastDay = world.state.day;
      const holdSell = options.holdSellLastDays > 0 && world.state.day > days - options.holdSellLastDays;
      if (!holdSell) world.sellAll();
    }
    if (world.state.yearOver) break;
  }
}

/**
 * Set `world` to the named scene (start, play, harvest or end; any other name
 * is start) and return the screen to draw over it, the best score to show,
 * the selected tool and the mouse position for the loop to paint.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'harvest' && name !== 'end') {
    playDays(world, START_DAYS, { holdHarvestFinalDay: false, holdSellLastDays: 0 });
    return { screen: SCREEN_TITLE, best: 0, tool: 'cangkul', mouse: null };
  }
  if (name === 'play') {
    playDays(world, PLAY_DAYS, { holdHarvestFinalDay: true, holdSellLastDays: 0 });
    return { screen: SCREEN_PLAY, best: world.state.coinsEarned, tool: 'siram', mouse: middleBed(world) };
  }
  if (name === 'harvest') {
    playDays(world, HARVEST_DAYS, { holdHarvestFinalDay: true, holdSellLastDays: 3 });
    return { screen: SCREEN_PLAY, best: world.state.coinsEarned, tool: 'siram', mouse: middleBed(world) };
  }
  playDays(world, END_DAYS, { holdHarvestFinalDay: false, holdSellLastDays: 0 });
  // The fixed step count lands a fraction short of the year boundary (the
  // day fraction 1/1800 is not exact in binary), so drain the last steps
  // until the world itself declares the year over.
  let guard = 0;
  while (!world.state.yearOver && guard < 7200) {
    world.step(STEP);
    guard += 1;
  }
  return { screen: SCREEN_OVER, best: world.score(), tool: 'cangkul', mouse: null };
}
