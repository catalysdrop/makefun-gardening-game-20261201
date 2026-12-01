// Taman Embun — boot and the one loop: input is read every frame, the world
// advances in fixed 1/60 s steps (several in a slow frame, none in a fast
// one), and the renderer paints what is there. The game moves between four
// screens: title, play, paused and year summary.
//
// ?seed=N fixes the weather, weeds and pests. ?shot=start|play|harvest|end
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  createWorld,
  EVENT_BUY,
  EVENT_CLEAR,
  EVENT_ERROR,
  EVENT_HARVEST,
  EVENT_HOE,
  EVENT_PEST,
  EVENT_PLANT,
  EVENT_RAIN,
  EVENT_SELL,
  EVENT_WATER,
  EVENT_YEAR,
} from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_SELL, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, toolbarHit } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  const view = { tool: scene.tool, mouse: scene.mouse, time: 2.5 };
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, view);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  const audio = createAudio();
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let lastWeather = world.state.weather;

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function playEvents(events) {
    if (events & EVENT_HOE) audio.play('hoe');
    if (events & EVENT_WATER) audio.play('water');
    if (events & EVENT_PLANT) audio.play('plant');
    if (events & EVENT_HARVEST) audio.play('harvest');
    if (events & EVENT_CLEAR) audio.play('clear');
    if (events & EVENT_BUY) audio.play('buy');
    if (events & EVENT_SELL) audio.play('sell');
    if (events & EVENT_ERROR) audio.play('error');
    if (events & EVENT_PEST) audio.play('pest');
    if (events & EVENT_RAIN) audio.play('rainStart');
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    lastWeather = world.state.weather;
    screen = SCREEN_PLAY;
    announce('Bermain. Cangkul bedengan, tanam benih, siram tiap hari.');
  }

  function endYear() {
    screen = SCREEN_OVER;
    const score = world.score();
    if (score > best) {
      best = score;
      saveBest(best);
    }
    audio.play('yearEnd');
    announce(`Tahun pertama selesai. Skor ${score}. Terbaik ${best}.`);
  }

  function useToolAt(x, y) {
    const hit = toolbarHit(x, y);
    if (hit) {
      if (hit.kind === 'tool') {
        input.selectTool(hit.id);
      } else if (hit.kind === 'buy') {
        playEvents(world.buySeed(hit.crop));
      } else if (hit.kind === 'sell') {
        playEvents(world.sellAll());
      }
      return;
    }
    const index = world.plotAt(x, y);
    if (index >= 0) playEvents(world.useTool(input.selectedTool(), index));
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Suara mati.' : 'Suara hidup.');
    }
    if (actions & ACTION_SELL && screen === SCREEN_PLAY) {
      playEvents(world.sellAll());
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Bermain.');
    }
    const click = input.takeClick();
    if (click) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
      else if (screen === SCREEN_PLAY) useToolAt(click.x, click.y);
    }
  }

  function step() {
    const events = world.step(STEP);
    playEvents(events);
    if (events & EVENT_YEAR) endYear();
    if (world.state.weather !== lastWeather) {
      lastWeather = world.state.weather;
      audio.setRain(world.state.weather === 'hujan');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, {
      tool: input.selectedTool(),
      mouse: input.mouseVisible() ? input.mousePosition() : null,
      time: now / 1000,
    });
  }

  // Leaving the tab pauses a running game rather than letting crops dry unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    }
  });

  announce('Taman Embun. Tekan Spasi atau klik untuk mulai.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
