// render-hud.js — screen-space interface for SUNGAI API: the quest panel,
// the archipelago minimap with gold route and task marker, compass strip,
// dawn clock and inventory, sailing stamina and wind readouts, NPC dialog
// box, title / pause / victory screens.

import {
  BRIDGES, DISTRICTS, DOCKS, MAIN_LIGHTHOUSE, RACE_BUOYS,
  SMALL_LIGHTHOUSES, WORLD,
} from './world-data.js';
import {
  activeQuest, clockLabel, dawnProgress, questProgressText, questTarget,
  starRating,
} from './state.js';
import { isMuted } from './audio.js';

const TAU = Math.PI * 2;

function panel(ctx, x, y, w, h, radius = 14) {
  ctx.save();
  ctx.fillStyle = 'rgba(7,20,36,0.78)';
  ctx.strokeStyle = 'rgba(255,201,92,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else line = trial;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}

// ---- quest panel (top-left) ----------------------------------------------

function drawQuestPanel(ctx, state) {
  const quest = activeQuest(state);
  panel(ctx, 18, 18, 372, 128);
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffc95c';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('SUNGAI API · THE LANTERN ARCHIPELAGO', 36, 46);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '800 23px system-ui, sans-serif';
  ctx.fillText(quest ? quest.title : 'Dawn over Sungai Api', 36, 78);
  ctx.fillStyle = '#cfe3f2';
  ctx.font = '500 16.5px system-ui, sans-serif';
  wrapText(ctx, questProgressText(state), 36, 106, 338, 21);
  // Six quest pips.
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(44 + i * 26, 132, 7, 0, TAU);
    ctx.fillStyle = i < state.questIndex ? '#ffc95c'
      : i === state.questIndex ? '#fff3d6' : 'rgba(255,255,255,0.25)';
    ctx.fill();
  }
  ctx.restore();
}

// ---- minimap (top-right) ---------------------------------------------------

function drawMinimap(ctx, view, state, entities) {
  const mw = 316;
  const mh = Math.round(mw * WORLD.height / WORLD.width);
  const mx = view.w - mw - 18;
  const my = 18;
  panel(ctx, mx - 8, my - 8, mw + 16, mh + 40);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(mx, my, mw, mh, 10);
  ctx.clip();
  ctx.fillStyle = '#0d2f47';
  ctx.fillRect(mx, my, mw, mh);
  const sx = (x) => mx + (x / WORLD.width) * mw;
  const sy = (y) => my + (y / WORLD.height) * mh;
  for (const d of DISTRICTS) {
    ctx.fillStyle = '#2e6b4e';
    ctx.beginPath();
    ctx.ellipse(sx(d.cx), sy(d.cy), (d.rx / WORLD.width) * mw, (d.ry / WORLD.height) * mh, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,233,184,0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(214,190,140,0.85)';
  ctx.lineWidth = 3;
  for (const seg of [...BRIDGES, ...DOCKS]) {
    ctx.beginPath();
    ctx.moveTo(sx(seg.ax), sy(seg.ay));
    ctx.lineTo(sx(seg.bx), sy(seg.by));
    ctx.stroke();
  }
  // Gold route on the map.
  const target = questTarget(state);
  ctx.strokeStyle = '#ffc95c';
  ctx.lineWidth = 3.5;
  ctx.setLineDash([7, 6]);
  ctx.lineDashOffset = -view.t * 26;
  ctx.beginPath();
  ctx.moveTo(sx(entities.player.x), sy(entities.player.y));
  ctx.lineTo(sx(target.x), sy(target.y));
  ctx.stroke();
  ctx.setLineDash([]);
  // Race buoys and lighthouses.
  for (const buoy of RACE_BUOYS) {
    ctx.fillStyle = '#ff7a5c';
    ctx.beginPath();
    ctx.arc(sx(buoy.x), sy(buoy.y), 3.5, 0, TAU);
    ctx.fill();
  }
  for (const lh of SMALL_LIGHTHOUSES) {
    const lit = state.litLights.includes(lh.id);
    ctx.fillStyle = lit ? '#ffe28a' : '#93a5ba';
    ctx.beginPath();
    ctx.arc(sx(lh.x), sy(lh.y), lit ? 6 : 4.5, 0, TAU);
    ctx.fill();
    if (lit) {
      ctx.strokeStyle = 'rgba(255,226,138,0.8)';
      ctx.beginPath();
      ctx.arc(sx(lh.x), sy(lh.y), 10, 0, TAU);
      ctx.stroke();
    }
  }
  ctx.fillStyle = state.mainLit ? '#fff0b0' : '#c8d4e4';
  ctx.beginPath();
  ctx.arc(sx(MAIN_LIGHTHOUSE.x), sy(MAIN_LIGHTHOUSE.y), state.mainLit ? 8 : 6, 0, TAU);
  ctx.fill();
  // Blinking task marker.
  if (Math.sin(view.t * 5) > -0.25) {
    ctx.fillStyle = '#ffc95c';
    ctx.beginPath();
    ctx.arc(sx(target.x), sy(target.y), 7, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#7a4d12';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // The courier.
  ctx.fillStyle = '#7ae7c8';
  ctx.beginPath();
  ctx.arc(sx(entities.player.x), sy(entities.player.y), 6, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#06352a';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '700 14.5px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`MAP · follow the gold route to ${target.label}`, mx + mw / 2, my + mh + 26);
  ctx.restore();
}

// ---- compass, clock, inventory ---------------------------------------------

function drawCompass(ctx, view, state, entities) {
  const cx = view.w / 2;
  panel(ctx, cx - 170, 16, 340, 44, 22);
  const target = questTarget(state);
  const bearing = Math.atan2(target.x - entities.player.x, -(target.y - entities.player.y));
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '800 19px system-ui, sans-serif';
  const dirs = [['N', 0], ['E', Math.PI / 2], ['S', Math.PI], ['W', -Math.PI / 2]];
  for (const [letter, angle] of dirs) {
    let rel = angle - bearing;
    while (rel > Math.PI) rel -= TAU;
    while (rel < -Math.PI) rel += TAU;
    const x = cx + rel * 92;
    if (Math.abs(rel) < 1.65) {
      ctx.fillStyle = letter === 'N' ? '#ff9d7a' : '#cfe3f2';
      ctx.fillText(letter, x, 46);
    }
  }
  ctx.fillStyle = '#ffc95c';
  ctx.beginPath();
  ctx.moveTo(cx, 24);
  ctx.lineTo(cx - 8, 38);
  ctx.lineTo(cx + 8, 38);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawClockAndInventory(ctx, view, state) {
  const y = view.h - 74;
  panel(ctx, 18, y, 454, 56);
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillText(`◐ ${clockLabel(state)}`, 36, y + 37);
  ctx.fillStyle = '#cfe3f2';
  ctx.font = '600 16.5px system-ui, sans-serif';
  ctx.fillText(dawnProgress(state) > 0.8 ? 'dawn' : 'before dawn', 128, y + 37);
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`Oil ×${state.oil}`, 250, y + 37);
  ctx.fillStyle = '#bff3ff';
  ctx.fillText(`Shells ${state.shells.size}/24`, 338, y + 37);
  ctx.restore();
}

function drawSailingGauges(ctx, view, state, entities) {
  if (entities.mode !== 'boat') return;
  const w = 360;
  const x = view.w / 2 - w / 2;
  const y = view.h - 92;
  panel(ctx, x, y, w, 74);
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('ROWING STAMINA', x + 18, y + 26);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.roundRect(x + 18, y + 34, 200, 13, 6);
  ctx.fill();
  ctx.fillStyle = state.stamina > 30 ? '#7ae7c8' : '#ff9d7a';
  ctx.beginPath();
  ctx.roundRect(x + 18, y + 34, 2 * state.stamina, 13, 6);
  ctx.fill();
  // Wind arrow: points where the wind blows toward, relative to screen.
  const wx = x + 286;
  const wy = y + 38;
  ctx.strokeStyle = '#7ae7ff';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(wx, wy, 24, 0, TAU);
  ctx.stroke();
  const a = state.windDir;
  ctx.beginPath();
  ctx.moveTo(wx - Math.cos(a) * 16, wy - Math.sin(a) * 16);
  ctx.lineTo(wx + Math.cos(a) * 16, wy + Math.sin(a) * 16);
  ctx.stroke();
  ctx.fillStyle = '#7ae7ff';
  ctx.beginPath();
  ctx.moveTo(wx + Math.cos(a) * 22, wy + Math.sin(a) * 22);
  ctx.lineTo(wx + Math.cos(a + 2.5) * 11, wy + Math.sin(a + 2.5) * 11);
  ctx.lineTo(wx + Math.cos(a - 2.5) * 11, wy + Math.sin(a - 2.5) * 11);
  ctx.closePath();
  ctx.fill();
  ctx.font = '700 13.5px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const factor = entities.windFactor ?? 1;
  ctx.fillStyle = factor >= 1 ? '#7ae7c8' : '#ff9d7a';
  ctx.fillText(factor >= 1.25 ? 'wind: running fast!' : factor >= 0.9 ? 'wind: fair' : 'wind: against you', wx, y + 64);
  ctx.restore();
}

function drawControlsHint(ctx, view, entities) {
  ctx.save();
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(220,238,250,0.88)';
  ctx.font = '600 15px system-ui, sans-serif';
  const modeHint = entities.mode === 'boat'
    ? 'WASD sail · E dock & step ashore'
    : entities.mode === 'cart'
      ? 'W/S speed · E step off the cart'
      : 'WASD walk · E interact / board · click set route marker';
  ctx.fillText(`${modeHint} · P pause · M ${isMuted() ? 'unmute' : 'mute'}`, view.w - 22, view.h - 24);
  ctx.restore();
}

// ---- dialog, notice, prompt --------------------------------------------------

function drawDialog(ctx, view, dialog) {
  const w = 760;
  const x = view.w / 2 - w / 2;
  const y = view.h - 196;
  panel(ctx, x, y, w, 108, 16);
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffc95c';
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillText(dialog.name, x + 28, y + 38);
  ctx.fillStyle = '#f4ecd8';
  ctx.font = '500 20px system-ui, sans-serif';
  wrapText(ctx, dialog.text, x + 28, y + 70, w - 56, 25);
  ctx.fillStyle = '#9fc6dd';
  ctx.font = '600 14.5px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('E / click ▸', x + w - 24, y + 94);
  ctx.restore();
}

function drawNotice(ctx, view, state) {
  if (!state.notice || state.elapsed > state.noticeUntil) return;
  ctx.save();
  ctx.font = '800 24px system-ui, sans-serif';
  const w = ctx.measureText(state.notice).width + 52;
  panel(ctx, view.w / 2 - w / 2, 118, w, 52, 26);
  ctx.fillStyle = '#fff3d6';
  ctx.textAlign = 'center';
  ctx.fillText(state.notice, view.w / 2, 152);
  ctx.restore();
}

function drawInteractPrompt(ctx, view, prompt) {
  if (!prompt) return;
  ctx.save();
  ctx.font = '700 18px system-ui, sans-serif';
  const w = ctx.measureText(prompt).width + 46;
  panel(ctx, view.w / 2 - w / 2, view.h - 148, w, 46, 23);
  ctx.fillStyle = '#aef2e2';
  ctx.textAlign = 'center';
  ctx.fillText(prompt, view.w / 2, view.h - 119);
  ctx.restore();
}

// ---- full screens --------------------------------------------------------------

function drawTitleScreen(ctx, view, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,14,28,0.62)';
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffc95c';
  ctx.font = '900 74px Georgia, serif';
  ctx.fillText('SUNGAI API', view.w / 2, view.h * 0.30);
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'italic 600 30px Georgia, serif';
  ctx.fillText('The Lantern Archipelago', view.w / 2, view.h * 0.30 + 48);
  ctx.fillStyle = '#e8f2fa';
  ctx.font = '500 20px system-ui, sans-serif';
  const lines = [
    'One night, five islands, six tasks. You are the lantern courier:',
    'cross bridges on foot, sail the river with the wind, ride the salt cart,',
    'and wake every lighthouse before dawn.',
    '',
    'WASD / arrows move · E interact & board · click set route marker',
    'P pause · M mute · collect 24 glowing shells',
  ];
  lines.forEach((line, i) => ctx.fillText(line, view.w / 2, view.h * 0.46 + i * 30));
  ctx.fillStyle = `rgba(255,226,150,${0.72 + 0.28 * Math.sin(t * 3.4)})`;
  ctx.font = '800 27px system-ui, sans-serif';
  ctx.fillText('Click or press Enter to begin', view.w / 2, view.h * 0.46 + lines.length * 30 + 42);
  ctx.restore();
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function drawWinScreen(ctx, view, state, compact) {
  const stars = starRating(state);
  if (compact) {
    // Small stats card: the lit lighthouse stays the hero of the shot.
    panel(ctx, 24, view.h - 254, 560, 118, 16);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffc95c';
    ctx.font = '900 30px Georgia, serif';
    ctx.fillText('DAWN OVER SUNGAI API', 304, view.h - 210);
    ctx.fillStyle = '#f4ecd8';
    ctx.font = '600 19px system-ui, sans-serif';
    ctx.fillText(`${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}  ·  time ${formatTime(state.elapsed)}  ·  shells ${state.shells.size}/24  ·  all 5 lighthouses lit`,
      304, view.h - 174);
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.fillStyle = 'rgba(20,16,30,0.55)';
  ctx.fillRect(0, 0, view.w, view.h);
  panel(ctx, view.w / 2 - 340, view.h * 0.20, 680, 380, 20);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffc95c';
  ctx.font = '900 52px Georgia, serif';
  ctx.fillText('DAWN OVER SUNGAI API', view.w / 2, view.h * 0.20 + 78);
  ctx.font = '44px system-ui, sans-serif';
  ctx.fillText(`${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`, view.w / 2, view.h * 0.20 + 140);
  ctx.fillStyle = '#f4ecd8';
  ctx.font = '600 22px system-ui, sans-serif';
  const rows = [
    `Night crossed in ${formatTime(state.elapsed)}`,
    `Glowing shells found ${state.shells.size} / 24`,
    'Lighthouses lit 5 / 5 — the river is safe',
    `Walked ${Math.round(state.stats.walked)}m · sailed ${Math.round(state.stats.sailed)}m · cart ${Math.round(state.stats.carted)}m`,
  ];
  rows.forEach((row, i) => ctx.fillText(row, view.w / 2, view.h * 0.20 + 196 + i * 36));
  ctx.fillStyle = '#aef2e2';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText('Press R to play the night again', view.w / 2, view.h * 0.20 + 196 + rows.length * 36 + 26);
  ctx.restore();
}

function drawPauseScreen(ctx, view) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,14,28,0.55)';
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '900 54px Georgia, serif';
  ctx.fillText('Paused', view.w / 2, view.h / 2 - 10);
  ctx.font = '600 21px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3f2';
  ctx.fillText('The river waits. Press P to continue.', view.w / 2, view.h / 2 + 38);
  ctx.restore();
}

// Main HUD entry. entities = { player, mode, windFactor, prompt }.
export function drawHud(ctx, view, state, entities) {
  if (state.phase === 'title') {
    drawTitleScreen(ctx, view, view.t);
    return;
  }
  drawQuestPanel(ctx, state);
  drawMinimap(ctx, view, state, entities);
  drawCompass(ctx, view, state, entities);
  drawClockAndInventory(ctx, view, state);
  drawSailingGauges(ctx, view, state, entities);
  drawControlsHint(ctx, view, entities);
  drawNotice(ctx, view, state);
  if (entities.dialog) drawDialog(ctx, view, entities.dialog);
  else drawInteractPrompt(ctx, view, entities.prompt);
  if (state.phase === 'won') drawWinScreen(ctx, view, state, entities.compactWin);
  if (state.paused) drawPauseScreen(ctx, view);
}
