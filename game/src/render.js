// Taman Embun — all drawing: the seasonal garden backdrop, top bar with its
// season calendar, beds with crops at five growth stages, weeds, pests and
// withered plants, the tool toolbar, the seed and harvest inventory, the
// watering can in hand, and the title / pause / summary overlays. The canvas
// backing store is fixed at 1280x720 here; CSS scales it to the window.
import { CROPS, CROP_ORDER, FONT, LAYOUT, PALETTE, RATING_CUTS, SEASONS, TOOLS } from './config.js';
import { dayInSeason, salePrice, seasonOf } from './world.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

const SEASON_NAMES = ['Semi', 'Panas', 'Gugur', 'Dingin'];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function pill(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
}

function text(ctx, str, x, y, size, color, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? '700' : '400'} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

/** Toolbar slot rectangle for a tool index. */
export function toolSlotRect(index) {
  const t = LAYOUT.toolbar;
  return {
    x: t.x + index * (t.slotWidth + t.gap),
    y: t.y,
    width: t.slotWidth,
    height: t.slotHeight,
  };
}

/** The green "+" buy button inside a seed slot. */
export function buyButtonRect(index) {
  const slot = toolSlotRect(index);
  return { x: slot.x + slot.width - 26, y: slot.y + 4, width: 22, height: 22 };
}

/** The sell button in the inventory row. */
export function sellButtonRect() {
  const inv = LAYOUT.inventory;
  return { x: inv.x + inv.width - 190, y: inv.y + 12, width: 180, height: 44 };
}

/**
 * Hit-test for clicks on the toolbar / inventory row. Returns
 * { kind: 'tool', id } | { kind: 'buy', crop } | { kind: 'sell' } | null.
 */
export function toolbarHit(x, y) {
  const sell = sellButtonRect();
  if (x >= sell.x && x < sell.x + sell.width && y >= sell.y && y < sell.y + sell.height) {
    return { kind: 'sell' };
  }
  for (let index = 0; index < TOOLS.length; index += 1) {
    const slot = toolSlotRect(index);
    if (x < slot.x || x >= slot.x + slot.width || y < slot.y || y >= slot.y + slot.height) continue;
    const tool = TOOLS[index];
    if (tool.crop) {
      const buy = buyButtonRect(index);
      if (x >= buy.x && x < buy.x + buy.width && y >= buy.y && y < buy.y + buy.height) {
        return { kind: 'buy', crop: tool.crop };
      }
    }
    return { kind: 'tool', id: tool.id };
  }
  return null;
}

function drawLeaf(ctx, x, y, size, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, size, size * 0.55, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - size * 0.8, y + size * 0.4);
  ctx.quadraticCurveTo(x, y - size * 0.2, x + size * 0.8, y - size * 0.4);
  ctx.stroke();
}

function drawSun(ctx, x, y, r) {
  ctx.fillStyle = '#ffd54f';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,213,79,0.7)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r + 4), y + Math.sin(a) * (r + 4));
    ctx.lineTo(x + Math.cos(a) * (r + 12), y + Math.sin(a) * (r + 12));
    ctx.stroke();
  }
}

function drawCloud(ctx, x, y, scale) {
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(x, y, 16 * scale, 0, Math.PI * 2);
  ctx.arc(x + 18 * scale, y + 3 * scale, 13 * scale, 0, Math.PI * 2);
  ctx.arc(x - 18 * scale, y + 4 * scale, 12 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function drawRain(ctx, time) {
  ctx.strokeStyle = 'rgba(70,130,200,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 40; i += 1) {
    const x = ((i * 173 + time * 160) % 1280 + 1280) % 1280;
    const y = ((i * 97 + time * 420) % 420) + 80;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 6, y + 16);
    ctx.stroke();
  }
}

function drawSnow(ctx, time) {
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 36; i += 1) {
    const x = ((i * 211 + time * 24) % 1280 + 1280) % 1280;
    const y = ((i * 131 + time * 60) % 420) + 80;
    ctx.beginPath();
    ctx.arc(x, y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawButterflies(ctx, time) {
  for (let i = 0; i < 3; i += 1) {
    const x = 200 + i * 380 + Math.sin(time * 0.9 + i * 2.1) * 46;
    const y = 130 + i * 60 + Math.cos(time * 1.3 + i) * 22;
    const flap = Math.sin(time * 10 + i) * 0.5;
    ctx.fillStyle = ['#f48fb1', '#fff176', '#ce93d8'][i];
    ctx.beginPath();
    ctx.ellipse(x - 5, y, 5, 3 + flap * 2, -0.5, 0, Math.PI * 2);
    ctx.ellipse(x + 5, y, 5, 3 + flap * 2, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBackground(ctx, state, time) {
  const season = seasonOf(state.day);
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 64, 1280, 432);
  ctx.fillStyle = season.ground;
  ctx.fillRect(0, 496, 1280, 224);
  drawSun(ctx, 1150, 120, 26);
  drawCloud(ctx, 220 + ((time * 6) % 900), 110, 1);
  drawCloud(ctx, 700 + ((time * 4 + 300) % 800), 150, 0.8);
  if (season.id === 'semi') drawButterflies(ctx, time);
  if (state.weather === 'hujan') drawRain(ctx, time);
  if (season.id === 'dingin') drawSnow(ctx, time);
}

function drawTopBar(ctx, state, score) {
  const bar = LAYOUT.topBar;
  ctx.fillStyle = PALETTE.cream;
  ctx.fillRect(0, 0, 1280, bar.height);
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(0, bar.height - 2, 1280, 2);
  drawLeaf(ctx, 34, 30, 13, PALETTE.leaf);
  text(ctx, 'TAMAN EMBUN', 56, 30, 24, PALETTE.ink, 'left', true);
  text(ctx, 'Kebun sendiri, panen sendiri', 56, 50, 12, PALETTE.muted);
  // Season calendar: four season boxes, five day-dots each.
  const season = seasonOf(state.day);
  const calX = 470;
  const boxW = 80;
  const boxH = 44;
  const boxY = 10;
  for (let s = 0; s < SEASONS.length; s += 1) {
    const x = calX + s * (boxW + 6);
    const current = SEASONS[s].id === season.id;
    ctx.fillStyle = current ? '#ffe082' : '#ffffff';
    roundRect(ctx, x, boxY, boxW, boxH, 8);
    ctx.fill();
    ctx.strokeStyle = current ? '#e6a700' : '#d8cbb0';
    ctx.lineWidth = current ? 2.5 : 1;
    ctx.stroke();
    text(ctx, SEASON_NAMES[s], x + boxW / 2, boxY + 16, 12, PALETTE.ink, 'center', current);
    for (let d = 0; d < 5; d += 1) {
      const dotX = x + 14 + d * 13;
      const dotY = boxY + 32;
      const isToday = current && d === dayInSeason(state.day) - 1;
      const done = current && d < dayInSeason(state.day) - 1;
      ctx.fillStyle = isToday ? PALETTE.red : done ? PALETTE.leaf : '#d8cbb0';
      ctx.beginPath();
      ctx.arc(dotX, dotY, isToday ? 5 : 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Right side: coins and score sit left of the year block, so nothing
  // overlaps the right-aligned year / weather lines.
  const right = 1264;
  text(ctx, `Tahun 1 · Hari ${state.day} / 20`, right, 22, 14, PALETTE.ink, 'right', true);
  const weatherText = state.weather === 'hujan' ? 'Hujan — tanah basah' : 'Cerah';
  text(ctx, weatherText, right, 42, 12, state.weather === 'hujan' ? '#2f6fb2' : PALETTE.muted, 'right');
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(856, 22, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8912a';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, '₡', 856, 26, 11, '#7a5c00', 'center', true);
  text(ctx, String(state.coins), 870, 26, 15, PALETTE.ink, 'left', true);
  text(ctx, `Skor ${score}`, 950, 26, 14, PALETTE.ink, 'left', true);
  text(ctx, `Panen ${state.harvests} / Terjual ${state.sold}`, right, 58, 12, PALETTE.muted, 'right');
  // Day progress bar under the top bar.
  const dayBar = LAYOUT.dayBar;
  ctx.fillStyle = '#e8dcc0';
  roundRect(ctx, dayBar.x, dayBar.y, dayBar.width, dayBar.height, 3);
  ctx.fill();
  ctx.fillStyle = PALETTE.leaf;
  roundRect(ctx, dayBar.x, dayBar.y, dayBar.width * Math.min(1, state.dayTime), dayBar.height, 3);
  ctx.fill();
}

function stageOf(progress) {
  if (progress < 0.2) return 0;
  if (progress < 0.4) return 1;
  if (progress < 0.6) return 2;
  if (progress < 0.85) return 3;
  return 4;
}

function drawCrop(ctx, crop, cx, groundY, time) {
  const p = crop.progress;
  const stage = stageOf(p);
  const def = CROPS[crop.id];
  if (crop.withered) {
    ctx.strokeStyle = '#8d6e3f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, groundY);
    ctx.quadraticCurveTo(cx - 6, groundY - 14, cx - 16, groundY - 8);
    ctx.moveTo(cx, groundY);
    ctx.quadraticCurveTo(cx + 8, groundY - 16, cx + 18, groundY - 10);
    ctx.stroke();
    pill(ctx, cx - 26, groundY - 58, 52, 18, '#8d6e3f');
    text(ctx, 'LAYU', cx, groundY - 45, 11, '#ffffff', 'center', true);
    return;
  }
  if (stage === 0) {
    ctx.fillStyle = '#5b3a1e';
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.arc(cx + i * 12, groundY - 4, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  // Stems and leaves, growing with the stage.
  const height = stage === 1 ? 14 : stage === 2 ? 26 : stage === 3 ? 38 : 46;
  ctx.strokeStyle = def.top;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, groundY);
  ctx.lineTo(cx, groundY - height);
  ctx.stroke();
  drawLeaf(ctx, cx - 10, groundY - height + 8, 9, def.top);
  drawLeaf(ctx, cx + 10, groundY - height + 12, 9, def.top);
  if (stage === 1) return;
  if (crop.id === 'wortel') {
    drawLeaf(ctx, cx - 6, groundY - height - 4, 8, '#57b25e');
    drawLeaf(ctx, cx + 7, groundY - height - 2, 8, '#57b25e');
    if (stage >= 3) {
      ctx.fillStyle = def.root;
      ctx.beginPath();
      ctx.moveTo(cx - 6, groundY - 2);
      ctx.lineTo(cx + 6, groundY - 2);
      ctx.lineTo(cx, groundY + 10);
      ctx.closePath();
      ctx.fill();
    }
  } else if (crop.id === 'tomat') {
    ctx.fillStyle = def.top;
    for (const [dx, dy] of [[-14, -18], [12, -22], [0, -30]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, groundY + dy, 11, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage >= 3) {
      ctx.fillStyle = def.fruit;
      const fruits = stage >= 4 ? [[-12, -14], [10, -20], [0, -8]] : [[-8, -14], [8, -18]];
      for (const [dx, dy] of fruits) {
        ctx.beginPath();
        ctx.arc(cx + dx, groundY + dy, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (crop.id === 'labu') {
    ctx.strokeStyle = def.top;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, groundY - 10);
    ctx.quadraticCurveTo(cx - 34, groundY - 22, cx - 52, groundY - 6);
    ctx.moveTo(cx, groundY - 10);
    ctx.quadraticCurveTo(cx + 34, groundY - 24, cx + 52, groundY - 8);
    ctx.stroke();
    drawLeaf(ctx, cx - 30, groundY - 16, 9, def.top);
    drawLeaf(ctx, cx + 30, groundY - 18, 9, def.top);
    if (stage >= 3) {
      ctx.fillStyle = def.fruit;
      ctx.beginPath();
      ctx.ellipse(cx, groundY - 12, stage >= 4 ? 26 : 16, stage >= 4 ? 19 : 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c96a12';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, groundY - 28);
      ctx.lineTo(cx, groundY + 4);
      ctx.stroke();
    }
  } else if (crop.id === 'bunga') {
    if (stage >= 3) {
      const hy = groundY - height - 12;
      ctx.fillStyle = def.fruit;
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(cx + Math.cos(a) * 13, hy + Math.sin(a) * 13, 7, 4, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#8d5a1e';
      ctx.beginPath();
      ctx.arc(cx, hy, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (p >= 1) {
    const tw = Math.sin(time * 3) * 1.5;
    ctx.fillStyle = '#fff59d';
    for (const [dx, dy] of [[-24, -40 + tw], [22, -48 - tw], [0, -58]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, groundY + dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    pill(ctx, cx - 42, groundY - 76, 84, 18, PALETTE.green);
    text(ctx, 'SIAP PANEN', cx, groundY - 63, 11, '#ffffff', 'center', true);
  }
}

function drawWeed(ctx, x, y) {
  ctx.strokeStyle = '#558b2f';
  ctx.lineWidth = 3;
  for (const dx of [-12, 0, 12]) {
    ctx.beginPath();
    ctx.moveTo(x + dx, y);
    ctx.quadraticCurveTo(x + dx + 3, y - 14, x + dx - 2, y - 20);
    ctx.stroke();
  }
}

function drawPest(ctx, pest, x, y, time) {
  const bob = Math.sin(time * 2 + x) * 2;
  if (pest === 'siput') {
    ctx.fillStyle = '#b0a58a';
    ctx.beginPath();
    ctx.ellipse(x, y + bob, 16, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8d7d63';
    ctx.beginPath();
    ctx.arc(x - 2, y - 6 + bob, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8d7d63';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x - 2, y - 6 + bob, 4.5, 0, Math.PI * 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 12, y - 4 + bob);
    ctx.lineTo(x + 16, y - 12 + bob);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#7cb342';
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.arc(x - 15 + i * 10, y + bob + Math.sin(time * 4 + i) * 1.5, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#33691e';
    ctx.beginPath();
    ctx.arc(x - 19, y - 4 + bob, 1.8, 0, Math.PI * 2);
    ctx.arc(x - 14, y - 4 + bob, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBeds(ctx, state, time, mouse) {
  const g = LAYOUT.garden;
  for (let index = 0; index < state.plots.length; index += 1) {
    const plot = state.plots[index];
    const col = index % g.cols;
    const row = Math.floor(index / g.cols);
    const x = g.x + col * (g.bedWidth + g.gap);
    const y = g.y + row * (g.bedHeight + g.gap);
    const cx = x + g.bedWidth / 2;
    const groundY = y + g.bedHeight - 14;
    ctx.fillStyle = plot.tilled ? (plot.moisture > 25 ? PALETTE.soilWet : PALETTE.soilTilled) : PALETTE.soilDry;
    roundRect(ctx, x, y, g.bedWidth, g.bedHeight, 10);
    ctx.fill();
    ctx.strokeStyle = plot.tilled ? 'rgba(0,0,0,0.25)' : '#b89b62';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (plot.tilled) {
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.lineWidth = 2;
      for (let f = 1; f <= 3; f += 1) {
        const fy = y + 18 + f * 16;
        ctx.beginPath();
        ctx.moveTo(x + 12, fy);
        ctx.lineTo(x + g.bedWidth - 12, fy);
        ctx.stroke();
      }
      if (plot.moisture > 0) {
        ctx.fillStyle = 'rgba(61,155,214,0.85)';
        const bw = (g.bedWidth - 24) * (plot.moisture / 100);
        roundRect(ctx, x + 12, y + g.bedHeight - 10, bw, 5, 2.5);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      for (let s = 0; s < 5; s += 1) {
        ctx.beginPath();
        ctx.arc(x + 24 + s * 30, y + 24 + (s % 2) * 34, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (plot.crop) drawCrop(ctx, plot.crop, cx, groundY, time);
    if (plot.weed) drawWeed(ctx, x + 26, groundY);
    if (plot.pest) drawPest(ctx, plot.pest, cx + 34, groundY - 6, time);
    if (mouse && mouse.x >= x && mouse.x < x + g.bedWidth && mouse.y >= y && mouse.y < y + g.bedHeight) {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2;
      roundRect(ctx, x + 1, y + 1, g.bedWidth - 2, g.bedHeight - 2, 10);
      ctx.stroke();
    }
  }
}

function drawToolIcon(ctx, tool, x, y) {
  ctx.save();
  ctx.translate(x, y);
  if (tool.id === 'cangkul') {
    ctx.strokeStyle = '#8d5a2b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-12, 12);
    ctx.lineTo(10, -10);
    ctx.stroke();
    ctx.fillStyle = '#9aa0a6';
    ctx.beginPath();
    ctx.moveTo(10, -10);
    ctx.lineTo(20, -2);
    ctx.lineTo(14, 4);
    ctx.lineTo(4, -4);
    ctx.closePath();
    ctx.fill();
  } else if (tool.id === 'siram') {
    ctx.fillStyle = PALETTE.water;
    roundRect(ctx, -14, -6, 22, 16, 4);
    ctx.fill();
    ctx.fillRect(8, -2, 12, 5);
    ctx.fillStyle = '#2f6fb2';
    ctx.fillRect(-14, -12, 10, 6);
    ctx.fillStyle = '#7cc4ee';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(20 + i * 2, 6 + i * 4, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (tool.id === 'sekop') {
    ctx.strokeStyle = '#8d5a2b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-10, 12);
    ctx.lineTo(8, -8);
    ctx.stroke();
    ctx.fillStyle = '#9aa0a6';
    ctx.beginPath();
    ctx.moveTo(8, -8);
    ctx.lineTo(18, 2);
    ctx.lineTo(10, 10);
    ctx.lineTo(2, 0);
    ctx.closePath();
    ctx.fill();
  } else if (tool.id === 'panen') {
    ctx.fillStyle = '#c98f4e';
    roundRect(ctx, -14, -8, 28, 14, 6);
    ctx.fill();
    ctx.strokeStyle = '#8d5a2b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, 6);
    ctx.lineTo(10, 6);
    ctx.stroke();
    ctx.fillStyle = '#d9382b';
    ctx.beginPath();
    ctx.arc(-6, -10, 5, 0, Math.PI * 2);
    ctx.arc(6, -10, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3f9e4d';
    ctx.beginPath();
    ctx.arc(0, -14, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (tool.crop) {
    const def = CROPS[tool.crop];
    ctx.fillStyle = '#e8dcc0';
    roundRect(ctx, -13, -12, 26, 24, 4);
    ctx.fill();
    ctx.strokeStyle = '#b89b62';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    drawLeaf(ctx, 0, -2, 8, def.top);
    ctx.fillStyle = def.fruit || def.root || def.top;
    ctx.beginPath();
    ctx.arc(0, 6, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawToolbar(ctx, state, tool) {
  const t = LAYOUT.toolbar;
  for (let index = 0; index < TOOLS.length; index += 1) {
    const item = TOOLS[index];
    const slot = toolSlotRect(index);
    const selected = tool === item.id;
    ctx.fillStyle = selected ? '#fff3c4' : PALETTE.panel;
    roundRect(ctx, slot.x, slot.y, slot.width, slot.height, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#e6a700' : '#d8cbb0';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    drawToolIcon(ctx, item, slot.x + 26, slot.y + 26);
    text(ctx, `[${item.key}]`, slot.x + 8, slot.y + 16, 11, PALETTE.muted);
    text(ctx, item.name, slot.x + 50, slot.y + 30, 14, PALETTE.ink, 'left', selected);
    if (item.crop) {
      const def = CROPS[item.crop];
      text(ctx, `Benih: ${state.seeds[item.crop]}`, slot.x + 50, slot.y + 48, 12, PALETTE.ink);
      const buy = buyButtonRect(index);
      ctx.fillStyle = state.coins >= def.seedPrice ? PALETTE.button : '#9e9e9e';
      roundRect(ctx, buy.x, buy.y, buy.width, buy.height, 5);
      ctx.fill();
      text(ctx, '+', buy.x + buy.width / 2, buy.y + 16, 15, '#ffffff', 'center', true);
      text(ctx, `${def.seedPrice} koin`, slot.x + slot.width - 8, slot.y + 58, 10, PALETTE.muted, 'right');
    }
  }
}

function drawInventory(ctx, state) {
  const inv = LAYOUT.inventory;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, inv.x, inv.y, inv.width, inv.height, 10);
  ctx.fill();
  ctx.strokeStyle = '#d8cbb0';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  let x = inv.x + 16;
  text(ctx, 'BENIH', x, inv.y + 26, 12, PALETTE.muted, 'left', true);
  x += 56;
  for (const id of CROP_ORDER) {
    const def = CROPS[id];
    ctx.fillStyle = def.top;
    ctx.beginPath();
    ctx.arc(x + 6, inv.y + 21, 5, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${def.name} ${state.seeds[id]}`, x + 16, inv.y + 26, 12, PALETTE.ink);
    x += 96;
  }
  text(ctx, 'PANEN', x + 8, inv.y + 26, 12, PALETTE.muted, 'left', true);
  x += 62;
  for (const id of CROP_ORDER) {
    const def = CROPS[id];
    ctx.fillStyle = def.fruit || def.root || def.top;
    ctx.beginPath();
    ctx.arc(x + 6, inv.y + 21, 5, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${def.name} ${state.harvest[id]} · ${salePrice(id, state.day)}`, x + 16, inv.y + 26, 12, PALETTE.ink);
    x += 96;
  }
  const sell = sellButtonRect();
  const hasHarvest = CROP_ORDER.some((id) => state.harvest[id] > 0);
  ctx.fillStyle = hasHarvest ? PALETTE.button : '#9e9e9e';
  roundRect(ctx, sell.x, sell.y, sell.width, sell.height, 8);
  ctx.fill();
  text(ctx, 'JUAL PANEN', sell.x + sell.width / 2, sell.y + 19, 14, '#ffffff', 'center', true);
  text(ctx, 'Tekan J', sell.x + sell.width / 2, sell.y + 36, 11, '#e8f5e9', 'center');
}

function drawWateringCan(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = PALETTE.water;
  roundRect(ctx, -16, -12, 26, 20, 5);
  ctx.fill();
  ctx.fillRect(10, -6, 14, 6);
  ctx.fillStyle = '#2f6fb2';
  ctx.fillRect(-16, -18, 12, 7);
  ctx.fillStyle = 'rgba(124,196,238,0.9)';
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.arc(26 + i * 2, 8 + i * 5, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawOverlayPanel(ctx, title, lines, foot, stars) {
  ctx.fillStyle = 'rgba(30,20,8,0.5)';
  ctx.fillRect(0, 64, 1280, 432);
  const w = 660;
  const h = 120 + lines.length * 26 + (stars ? 44 : 0) + 44;
  const x = (1280 - w) / 2;
  const y = 150;
  ctx.fillStyle = PALETTE.cream;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#e6a700';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, title, 640, y + 48, 30, PALETTE.ink, 'center', true);
  let ly = y + 86;
  for (const line of lines) {
    text(ctx, line, 640, ly, 15, PALETTE.ink, 'center');
    ly += 26;
  }
  if (stars) {
    let starsText = '';
    for (let i = 0; i < 5; i += 1) starsText += i < stars ? '★' : '☆';
    text(ctx, starsText, 640, ly + 8, 30, '#e6a700', 'center');
    ly += 44;
  }
  text(ctx, foot, 640, y + h - 20, 14, PALETTE.muted, 'center');
}

export function createRenderer(canvas) {
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');

  /**
   * Paint one frame. `view` carries the screen, the best score, the selected
   * tool, the mouse position (or null) and the animation time in seconds.
   */
  function draw(state, screen, best, view) {
    const score = state.coinsEarned + 5 * state.harvests;
    drawBackground(ctx, state, view.time);
    drawTopBar(ctx, state, score);
    drawBeds(ctx, state, view.time, screen === SCREEN_PLAY ? view.mouse : null);
    drawToolbar(ctx, state, view.tool);
    drawInventory(ctx, state);
    text(ctx, state.message, 640, LAYOUT.hintY, 14, PALETTE.ink, 'center');
    text(ctx, '1–8 ganti alat · J jual panen · P jeda · M suara', 640, LAYOUT.shortcutsY, 12, PALETTE.muted, 'center');
    if (screen === SCREEN_PLAY && view.tool === 'siram' && view.mouse) {
      drawWateringCan(ctx, view.mouse.x, view.mouse.y - 10);
    }
    if (screen === SCREEN_TITLE) {
      drawOverlayPanel(
        ctx,
        'TAMAN EMBUN',
        [
          'Cangkul bedengan dengan Cangkul (1), lalu tanam benih (3–6).',
          'Siram dengan Siram (2) — tanaman hanya tumbuh di tanah basah.',
          'Panen saat SIAP PANEN (7), jual panen dengan J untuk koin.',
          'Bersihkan gulma, hama dan tanaman layu dengan Sekop (8).',
          'Satu tahun = 20 hari, 4 musim. Panen terbanyak menang!',
        ],
        `Skor terbaik: ${best}   ·   Klik atau tekan Spasi untuk mulai`,
        0,
      );
    } else if (screen === SCREEN_PAUSED) {
      drawOverlayPanel(ctx, 'JEDA', ['Istirahat sebentar — kebunmu menunggu.'], 'Tekan P atau klik untuk lanjut', 0);
    } else if (screen === SCREEN_OVER) {
      let rating = 1;
      for (let i = 0; i < RATING_CUTS.length; i += 1) {
        if (score >= RATING_CUTS[i]) {
          rating = 5 - i;
          break;
        }
      }
      drawOverlayPanel(
        ctx,
        'PANEN TAHUN PERTAMA SELESAI',
        [
          `Panen: ${state.harvests} tanaman  ·  Terjual: ${state.sold} panen`,
          `Koin dari penjualan: ${state.coinsEarned}`,
          `Skor akhir: ${score}`,
          `Skor terbaik: ${Math.max(best, score)}`,
        ],
        'Klik atau tekan Spasi untuk main lagi',
        rating,
      );
    }
  }

  return { draw };
}
