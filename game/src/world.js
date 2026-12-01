// Taman Embun — the garden's rules and state, with no drawing and no browser
// in it: 24 beds, four crops, seasons, weather, weeds and pests, coins and
// score. step() advances one fixed step and returns what happened as bit
// flags, so the caller can react (sounds, messages) without the world knowing
// about screens or sound. Nothing here allocates after createWorld returns.
import {
  CROPS, CROP_ORDER, DAY_SECONDS, DAYS_PER_SEASON, DAYS_PER_YEAR, LAYOUT,
  PEST_EAT_PER_DAY, POINTS_PER_HARVEST, RATING_CUTS, SEASONS, START_COINS,
  START_SEEDS, WITHER_AFTER_DAYS,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_HOE = 1;
export const EVENT_WATER = 2;
export const EVENT_PLANT = 4;
export const EVENT_HARVEST = 8;
export const EVENT_CLEAR = 16;
export const EVENT_BUY = 32;
export const EVENT_SELL = 64;
export const EVENT_ERROR = 128;
export const EVENT_DAY = 256;
export const EVENT_YEAR = 512;
export const EVENT_RAIN = 1024;
export const EVENT_PEST = 2048;

const PLOT_COUNT = LAYOUT.garden.cols * LAYOUT.garden.rows;

function emptyPlot() {
  return { tilled: false, moisture: 0, crop: null, weed: false, pest: null };
}

function emptyCrop(id) {
  return { id, progress: 0, ripeDays: 0, withered: false };
}

/** Which season a day belongs to (day 1..20). */
export function seasonOf(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

/** Day number inside its season (1..5). */
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** Sale price of one harvested crop, with the season bonus applied. */
export function salePrice(cropId, day) {
  const crop = CROPS[cropId];
  const season = seasonOf(day);
  const mult = crop.bonusSeason === season.id ? crop.bonus : 1;
  return Math.round(crop.sellPrice * mult);
}

export function createWorld(random) {
  const plots = [];
  for (let index = 0; index < PLOT_COUNT; index += 1) plots.push(emptyPlot());
  const state = {
    day: 1,
    dayTime: 0,
    weather: 'cerah',
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvest: { wortel: 0, tomat: 0, labu: 0, bunga: 0 },
    coinsEarned: 0,
    harvests: 0,
    sold: 0,
    plots,
    yearOver: false,
    message: 'Selamat datang di Taman Embun! Cangkul bedengan, tanam benih, siram tiap hari.',
  };

  function reset() {
    state.day = 1;
    state.dayTime = 0;
    state.weather = 'cerah';
    state.coins = START_COINS;
    state.seeds = { ...START_SEEDS };
    state.harvest = { wortel: 0, tomat: 0, labu: 0, bunga: 0 };
    state.coinsEarned = 0;
    state.harvests = 0;
    state.sold = 0;
    state.yearOver = false;
    state.message = 'Selamat datang di Taman Embun! Cangkul bedengan, tanam benih, siram tiap hari.';
    for (let index = 0; index < plots.length; index += 1) plots[index] = emptyPlot();
  }

  function pickEmptyTilled() {
    const free = [];
    for (let index = 0; index < plots.length; index += 1) {
      const plot = plots[index];
      if (plot.tilled && !plot.crop && !plot.weed && !plot.pest) free.push(index);
    }
    return free;
  }

  function newDay() {
    const season = seasonOf(state.day);
    const rainy = random() < season.rainChance;
    state.weather = rainy ? 'hujan' : 'cerah';
    let events = EVENT_DAY;
    if (rainy) {
      events |= EVENT_RAIN;
      for (const plot of plots) if (plot.tilled) plot.moisture = 100;
    }
    // Ripe crops age one day; two days unharvested and they wither.
    for (const plot of plots) {
      if (!plot.crop || plot.crop.withered) continue;
      if (plot.crop.progress >= 1) {
        plot.crop.ripeDays += 1;
        if (plot.crop.ripeDays >= WITHER_AFTER_DAYS) {
          plot.crop.withered = true;
          state.message = 'Ada tanaman layu! Bersihkan dengan sekop.';
        }
      }
    }
    // 0-2 weeds sprout on random tilled empty beds.
    const weedCount = Math.floor(random() * 3);
    const free = pickEmptyTilled();
    for (let n = 0; n < weedCount && free.length > 0; n += 1) {
      const pick = free.splice(Math.floor(random() * free.length), 1)[0];
      plots[pick].weed = true;
    }
    // A pest may move onto a random growing crop; the chance grows with the day.
    const growing = [];
    for (let index = 0; index < plots.length; index += 1) {
      const plot = plots[index];
      if (plot.crop && !plot.crop.withered && plot.crop.progress < 1 && !plot.pest) growing.push(index);
    }
    if (growing.length > 0 && random() < 0.05 + state.day * 0.008) {
      const pick = growing[Math.floor(random() * growing.length)];
      plots[pick].pest = random() < 0.5 ? 'siput' : 'ulat';
      events |= EVENT_PEST;
      state.message = 'Hama muncul di kebun! Bersihkan dengan sekop.';
    }
    return events;
  }

  /**
   * One fixed step. Growth only happens while the soil is wet; winter stops
   * growth outright. Pests nibble progress away until cleared.
   */
  function step(dt) {
    if (state.yearOver) return EVENT_NONE;
    let events = EVENT_NONE;
    const season = seasonOf(state.day);
    const dayFrac = dt / DAY_SECONDS;
    state.dayTime += dayFrac;
    for (const plot of plots) {
      if (!plot.tilled) continue;
      if (state.weather === 'hujan') {
        plot.moisture = 100;
      } else if (plot.moisture > 0) {
        plot.moisture = Math.max(0, plot.moisture - season.dryPerDay * dayFrac);
      }
      if (!plot.crop || plot.crop.withered) continue;
      if (plot.pest) {
        plot.crop.progress = Math.max(0, plot.crop.progress - PEST_EAT_PER_DAY * dayFrac);
      }
      if (plot.moisture > 0 && season.mult > 0 && plot.crop.progress < 1) {
        const crop = CROPS[plot.crop.id];
        plot.crop.progress = Math.min(1, plot.crop.progress + (season.mult / crop.ripenDays) * dayFrac);
      }
    }
    if (state.dayTime >= 1) {
      state.dayTime -= 1;
      state.day += 1;
      if (state.day > DAYS_PER_YEAR) {
        state.day = DAYS_PER_YEAR;
        state.dayTime = 1;
        state.yearOver = true;
        return EVENT_YEAR;
      }
      events |= newDay();
    }
    return events;
  }

  /** Bed index at logical coordinates, or -1 when the point is no bed. */
  function plotAt(x, y) {
    const g = LAYOUT.garden;
    const col = Math.floor((x - g.x) / (g.bedWidth + g.gap));
    const row = Math.floor((y - g.y) / (g.bedHeight + g.gap));
    if (col < 0 || col >= g.cols || row < 0 || row >= g.rows) return -1;
    const bx = g.x + col * (g.bedWidth + g.gap);
    const by = g.y + row * (g.bedHeight + g.gap);
    if (x < bx || x >= bx + g.bedWidth || y < by || y >= by + g.bedHeight) return -1;
    return row * g.cols + col;
  }

  /** Rectangle of a bed, for the renderer and the autopilot. */
  function plotRect(index) {
    const g = LAYOUT.garden;
    const col = index % g.cols;
    const row = Math.floor(index / g.cols);
    return {
      x: g.x + col * (g.bedWidth + g.gap),
      y: g.y + row * (g.bedHeight + g.gap),
      width: g.bedWidth,
      height: g.bedHeight,
    };
  }

  function blockedByWeedOrPest(plot) {
    return plot.weed || plot.pest !== null;
  }

  /**
   * Use a tool on a bed. Returns event flags; failures set state.message and
   * return EVENT_ERROR so the caller can buzz.
   */
  function useTool(toolId, index) {
    if (index < 0 || index >= plots.length) return EVENT_NONE;
    const plot = plots[index];
    const season = seasonOf(state.day);
    if (blockedByWeedOrPest(plot) && toolId !== 'sekop' && toolId !== 'panen') {
      state.message = 'Ada gulma atau hama di sini — bersihkan dulu dengan sekop (8).';
      return EVENT_ERROR;
    }
    if (toolId === 'cangkul') {
      if (plot.tilled) {
        state.message = 'Bedengan ini sudah dicangkul.';
        return EVENT_ERROR;
      }
      plot.tilled = true;
      plot.moisture = 0;
      state.message = 'Bedengan siap ditanami.';
      return EVENT_HOE;
    }
    if (toolId === 'siram') {
      if (!plot.tilled) {
        state.message = 'Cangkul dulu bedengan ini sebelum disiram.';
        return EVENT_ERROR;
      }
      if (season.id === 'dingin') {
        state.message = 'Air membeku di musim Dingin — tidak bisa menyiram!';
        return EVENT_ERROR;
      }
      plot.moisture = 100;
      state.message = 'Tanah disiram sampai basah.';
      return EVENT_WATER;
    }
    if (toolId === 'panen') {
      if (!plot.crop) {
        state.message = 'Tidak ada tanaman di sini.';
        return EVENT_ERROR;
      }
      if (plot.crop.withered) {
        state.message = 'Tanaman sudah layu — bersihkan dengan sekop.';
        return EVENT_ERROR;
      }
      if (plot.crop.progress < 1) {
        state.message = 'Belum siap panen — tunggu sampai matang.';
        return EVENT_ERROR;
      }
      state.harvest[plot.crop.id] += 1;
      state.harvests += 1;
      state.message = `${CROPS[plot.crop.id].name} dipanen! Jual dengan tombol JUAL PANEN.`;
      plot.crop = null;
      plot.pest = null;
      return EVENT_HARVEST;
    }
    if (toolId === 'sekop') {
      if (plot.weed) {
        plot.weed = false;
        state.message = 'Gulma dibersihkan.';
        return EVENT_CLEAR;
      }
      if (plot.pest) {
        plot.pest = null;
        state.message = 'Hama diusir dari kebun.';
        return EVENT_CLEAR;
      }
      if (plot.crop && plot.crop.withered) {
        plot.crop = null;
        state.message = 'Tanaman layu dibersihkan.';
        return EVENT_CLEAR;
      }
      if (plot.tilled && !plot.crop) {
        plot.tilled = false;
        plot.moisture = 0;
        state.message = 'Bedengan diratakan kembali.';
        return EVENT_CLEAR;
      }
      state.message = 'Tidak ada yang perlu dibersihkan di sini.';
      return EVENT_ERROR;
    }
    // Seed tools: wortel / tomat / labu / bunga.
    const crop = CROPS[toolId];
    if (!crop) return EVENT_NONE;
    if (!plot.tilled) {
      state.message = 'Cangkul dulu bedengan ini sebelum menanam.';
      return EVENT_ERROR;
    }
    if (plot.crop) {
      state.message = 'Bedengan ini sudah ada tanamannya.';
      return EVENT_ERROR;
    }
    if (state.seeds[toolId] <= 0) {
      state.message = `Benih ${crop.name} habis — beli dengan tombol + di toolbar.`;
      return EVENT_ERROR;
    }
    state.seeds[toolId] -= 1;
    plot.crop = emptyCrop(toolId);
    state.message = `${crop.name} ditanam. Siram supaya tumbuh!`;
    return EVENT_PLANT;
  }

  /** Buy one seed of a crop, if the coins cover it. */
  function buySeed(cropId) {
    const crop = CROPS[cropId];
    if (!crop) return EVENT_NONE;
    if (state.coins < crop.seedPrice) {
      state.message = `Koin tidak cukup untuk benih ${crop.name} (${crop.seedPrice} koin).`;
      return EVENT_ERROR;
    }
    state.coins -= crop.seedPrice;
    state.seeds[cropId] += 1;
    state.message = `Benih ${crop.name} dibeli (${crop.seedPrice} koin).`;
    return EVENT_BUY;
  }

  /** Sell every harvested crop at the day's prices. */
  function sellAll() {
    let count = 0;
    let total = 0;
    for (const id of CROP_ORDER) {
      const n = state.harvest[id];
      if (n <= 0) continue;
      count += n;
      total += n * salePrice(id, state.day);
    }
    if (count === 0) {
      state.message = 'Belum ada panen untuk dijual.';
      return EVENT_ERROR;
    }
    for (const id of CROP_ORDER) state.harvest[id] = 0;
    state.coins += total;
    state.coinsEarned += total;
    state.sold += count;
    state.message = `Terjual ${count} panen seharga ${total} koin!`;
    return EVENT_SELL;
  }

  /** Final score: coins earned from sales plus 5 per harvest. */
  function score() {
    return state.coinsEarned + POINTS_PER_HARVEST * state.harvests;
  }

  /** Year-end rating, 1-5 stars, from the final score. */
  function rating() {
    const value = score();
    if (value >= RATING_CUTS[0]) return 5;
    if (value >= RATING_CUTS[1]) return 4;
    if (value >= RATING_CUTS[2]) return 3;
    if (value >= RATING_CUTS[3]) return 2;
    return 1;
  }

  reset();
  return { state, reset, step, plotAt, plotRect, useTool, buySeed, sellAll, score, rating };
}
