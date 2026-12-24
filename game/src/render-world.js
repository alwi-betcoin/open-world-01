// render-world.js — draws the Lantern Archipelago: night river water with
// ripples and lantern reflections, five island districts with houses,
// mangroves, salt pans and a windmill, bridges and piers, lighthouses
// with rotating beams, the sailboat, the rail cart, NPCs, the lantern
// courier, the gold quest route, drizzle and the dawn sky wash.

import {
  BRIDGES, DISTRICTS, DOCKS, HOUSES, LANTERN_POSTS, MAIN_LIGHTHOUSE,
  MARKET_BOATS, NPCS, RACE_BUOYS, RAIL_LOOP, SALT_PANS, SHELLS,
  SMALL_LIGHTHOUSES, SLUICE_GATE, SLUICE_LEVER, TREES, WAREHOUSE, WINDMILL,
  seededRandom,
} from './world-data.js';
import { activeQuest, dawnProgress } from './state.js';

const TAU = Math.PI * 2;

function mixColor(a, b, f) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * f)).join(',')})`;
}

function glowDot(ctx, x, y, radius, color, alpha) {
  const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function labelPill(ctx, x, y, text, font, fg = '#ffe9b8') {
  ctx.save();
  ctx.font = font;
  const w = ctx.measureText(text).width + 18;
  ctx.fillStyle = 'rgba(8,20,34,0.72)';
  ctx.strokeStyle = 'rgba(255,201,92,0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 13, w, 26, 13);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
  ctx.restore();
}

// ---- water ---------------------------------------------------------------

function drawRiverWater(ctx, view, dawn) {
  const grad = ctx.createLinearGradient(0, view.camY, 0, view.camY + view.h);
  grad.addColorStop(0, mixColor('#0a2740', '#2c4a63', dawn));
  grad.addColorStop(1, mixColor('#0e3852', '#5f7182', dawn * 0.85));
  ctx.fillStyle = grad;
  ctx.fillRect(view.camX, view.camY, view.w, view.h);

  // Animated ripple arcs on a hashed grid, plus star sparkle at night.
  const cell = 130;
  const x0 = Math.floor(view.camX / cell) - 1;
  const y0 = Math.floor(view.camY / cell) - 1;
  ctx.lineWidth = 2;
  for (let gx = x0; gx < x0 + view.w / cell + 2; gx++) {
    for (let gy = y0; gy < y0 + view.h / cell + 2; gy++) {
      const rnd = seededRandom(gx * 73856093 ^ gy * 19349663);
      for (let i = 0; i < 3; i++) {
        const rx = gx * cell + rnd() * cell;
        const ry = gy * cell + rnd() * cell;
        const phase = view.t * 0.9 + rnd() * TAU;
        const len = 14 + rnd() * 26 + Math.sin(phase) * 5;
        ctx.strokeStyle = `rgba(150,205,235,${0.10 + 0.07 * Math.sin(phase)})`;
        ctx.beginPath();
        ctx.arc(rx, ry, len, Math.PI * 1.08, Math.PI * 1.55);
        ctx.stroke();
      }
      if (dawn < 0.7 && rnd() > 0.55) {
        ctx.fillStyle = `rgba(255,255,240,${(0.5 - dawn * 0.5) * (0.4 + 0.6 * Math.abs(Math.sin(view.t + gx + gy)))})`;
        ctx.fillRect(gx * cell + rnd() * cell, gy * cell + rnd() * cell, 2.4, 2.4);
      }
    }
  }
}

// Shimmering vertical reflection streak under a lantern over water.
function drawLanternReflection(ctx, x, y, t, strength = 1) {
  ctx.save();
  for (let i = 0; i < 7; i++) {
    const wobble = Math.sin(t * 2.4 + i * 1.7 + x * 0.05) * (3 + i * 1.6);
    const w = 16 - i * 1.7;
    ctx.fillStyle = `rgba(255,183,77,${(0.30 - i * 0.036) * strength})`;
    ctx.fillRect(x - w / 2 + wobble, y + 6 + i * 9, w, 4.5);
  }
  ctx.restore();
}

// ---- land ----------------------------------------------------------------

function drawIsland(ctx, d, dawn) {
  ctx.save();
  // Shore shadow in the water, sandy rim, then night ground.
  ctx.fillStyle = 'rgba(4,18,30,0.45)';
  ctx.beginPath();
  ctx.ellipse(d.cx, d.cy + 16, d.rx + 22, d.ry + 18, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = mixColor(d.rim, '#e8c9a0', dawn * 0.5);
  ctx.beginPath();
  ctx.ellipse(d.cx, d.cy, d.rx, d.ry, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = mixColor(d.ground, '#4d7a58', dawn * 0.55);
  ctx.beginPath();
  ctx.ellipse(d.cx, d.cy, d.rx - 34, d.ry - 30, 0, 0, TAU);
  ctx.fill();
  // Mottled ground patches.
  const rnd = seededRandom(d.cx * 7 + d.cy);
  for (let i = 0; i < 26; i++) {
    const a = rnd() * TAU;
    const r = Math.sqrt(rnd()) * 0.82;
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,220,0.045)' : 'rgba(0,20,10,0.10)';
    ctx.beginPath();
    ctx.ellipse(d.cx + Math.cos(a) * d.rx * r, d.cy + Math.sin(a) * d.ry * r,
      40 + rnd() * 90, 22 + rnd() * 44, rnd() * TAU, 0, TAU);
    ctx.fill();
  }
  // A worn path cross through the district centre.
  ctx.strokeStyle = 'rgba(214,190,140,0.5)';
  ctx.lineWidth = 26;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(d.cx - d.rx * 0.78, d.cy + 30);
  ctx.quadraticCurveTo(d.cx, d.cy - 46, d.cx + d.rx * 0.78, d.cy + 16);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(d.cx - 20, d.cy - d.ry * 0.72);
  ctx.quadraticCurveTo(d.cx + 34, d.cy, d.cx - 8, d.cy + d.ry * 0.74);
  ctx.stroke();
  ctx.restore();
}

function drawSaltPans(ctx) {
  for (const pan of SALT_PANS) {
    ctx.fillStyle = '#e9e4d2';
    ctx.fillRect(pan.x, pan.y, pan.w, pan.h);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(pan.x + 6, pan.y + 6, pan.w - 12, pan.h - 12);
    ctx.strokeStyle = '#8a7a5c';
    ctx.lineWidth = 3;
    ctx.strokeRect(pan.x, pan.y, pan.w, pan.h);
  }
  labelPill(ctx, 2580, 1492, 'Salt Pans', '600 15px system-ui, sans-serif', '#fff3d6');
}

function drawHouse(ctx, house) {
  const w = 74;
  const h = 56;
  ctx.save();
  ctx.translate(house.x, house.y);
  ctx.rotate((house.rot % 0.5) - 0.25);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(-w / 2 + 5, -h / 2 + 8, w, h);
  ctx.fillStyle = house.tone > 0.5 ? '#7a5c42' : '#6b5138';
  ctx.fillRect(-w / 2, -h / 2, w, h);
  const roofColors = ['#a34a3a', '#8c5a2e', '#5d7a8c', '#96603a'];
  ctx.fillStyle = roofColors[Math.floor(house.tone * 4) % 4];
  ctx.beginPath();
  ctx.moveTo(-w / 2 - 7, 0);
  ctx.lineTo(0, -h / 2 - 16);
  ctx.lineTo(w / 2 + 7, 0);
  ctx.lineTo(w / 2 + 7, 9);
  ctx.lineTo(-w / 2 - 7, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,205,110,0.95)';
  ctx.fillRect(-22, 12, 13, 15);
  ctx.fillRect(10, 12, 13, 15);
  ctx.fillStyle = '#3d2c1c';
  ctx.fillRect(-6, 14, 12, 24);
  ctx.restore();
  glowDot(ctx, house.x, house.y + 18, 46, 'rgba(255,190,90,0.55)', 0.35);
}

function drawWarehouse(ctx, t) {
  const { x, y } = WAREHOUSE;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(x - 78, y - 40, 168, 104);
  ctx.fillStyle = '#5d4630';
  ctx.fillRect(x - 84, y - 48, 168, 104);
  ctx.fillStyle = '#7c3f31';
  ctx.beginPath();
  ctx.moveTo(x - 96, y - 48);
  ctx.lineTo(x, y - 102);
  ctx.lineTo(x + 96, y - 48);
  ctx.lineTo(x + 96, y - 34);
  ctx.lineTo(x - 96, y - 34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2e2013';
  ctx.fillRect(x - 30, y - 6, 60, 62);
  ctx.strokeStyle = '#c9a35c';
  ctx.lineWidth = 3;
  ctx.strokeRect(x - 30, y - 6, 60, 62);
  // Oil barrels stacked by the door.
  for (const [bx, by] of [[-64, 34], [-40, 42], [52, 38], [74, 30]]) {
    ctx.fillStyle = '#8c5a2e';
    ctx.beginPath();
    ctx.arc(x + bx, y + by, 13, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#54371a';
    ctx.stroke();
    ctx.fillStyle = '#e8b04b';
    ctx.beginPath();
    ctx.arc(x + bx, y + by, 5, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  glowDot(ctx, x, y + 6, 90, 'rgba(255,190,90,0.6)', 0.4 + 0.08 * Math.sin(t * 3));
  labelPill(ctx, x, y + 96, 'Oil Warehouse', '700 16px system-ui, sans-serif');
}

function drawTree(ctx, tree, mangrove) {
  ctx.save();
  ctx.translate(tree.x, tree.y);
  if (mangrove) {
    ctx.strokeStyle = '#3a2c1c';
    ctx.lineWidth = 4;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + tree.rot;
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.quadraticCurveTo(Math.cos(a) * 16, 14, Math.cos(a) * 26, 26);
      ctx.stroke();
    }
  }
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(4, 14, 30, 10, 0, 0, TAU);
  ctx.fill();
  const greens = mangrove ? ['#1d4d33', '#256544', '#2e7a4e'] : ['#245c3e', '#2e7049', '#3a8557'];
  for (let i = 0; i < 4; i++) {
    const a = tree.rot + i * 1.7;
    ctx.fillStyle = greens[i % 3];
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 13, -12 + Math.sin(a) * 9, 21 - i * 2, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(190,255,200,0.20)';
  ctx.beginPath();
  ctx.arc(-7, -22, 12, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawMarketBoat(ctx, boat, t) {
  const canopies = ['#d96c4f', '#e8b04b', '#4f9da6', '#c95d8f', '#7fb069'];
  ctx.save();
  ctx.translate(boat.x, boat.y + Math.sin(t * 1.3 + boat.x * 0.02) * 2.5);
  ctx.rotate(boat.rot);
  ctx.fillStyle = '#5d4630';
  ctx.beginPath();
  ctx.moveTo(-52, 0);
  ctx.quadraticCurveTo(-30, -17, 34, -15);
  ctx.quadraticCurveTo(58, 0, 34, 15);
  ctx.quadraticCurveTo(-30, 17, -52, 0);
  ctx.fill();
  ctx.fillStyle = canopies[Math.floor(boat.tone * canopies.length) % canopies.length];
  ctx.beginPath();
  ctx.moveTo(-34, 0);
  ctx.quadraticCurveTo(0, -26, 34, 0);
  ctx.quadraticCurveTo(0, 10, -34, 0);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,240,200,0.9)';
  for (let i = -2; i <= 2; i++) ctx.fillRect(i * 13 - 4, -3, 8, 7);
  ctx.restore();
  glowDot(ctx, boat.x, boat.y, 52, 'rgba(255,190,90,0.55)', 0.4);
  drawLanternReflection(ctx, boat.x, boat.y + 14, t, 0.8);
}

function drawBridgeOrPier(ctx, seg, pier) {
  const angle = Math.atan2(seg.by - seg.ay, seg.bx - seg.ax);
  const len = Math.hypot(seg.bx - seg.ax, seg.by - seg.ay);
  ctx.save();
  ctx.translate(seg.ax, seg.ay);
  ctx.rotate(angle);
  ctx.fillStyle = 'rgba(4,18,30,0.4)';
  ctx.fillRect(0, -seg.width / 2 + 8, len, seg.width);
  ctx.fillStyle = pier ? '#7a5c3a' : '#86663f';
  ctx.fillRect(0, -seg.width / 2, len, seg.width);
  ctx.strokeStyle = 'rgba(60,40,20,0.55)';
  ctx.lineWidth = 2;
  for (let x = 8; x < len; x += 26) {
    ctx.beginPath();
    ctx.moveTo(x, -seg.width / 2);
    ctx.lineTo(x, seg.width / 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#543d24';
  ctx.fillRect(0, -seg.width / 2 - 4, len, 7);
  ctx.fillRect(0, seg.width / 2 - 3, len, 7);
  for (let x = 20; x < len; x += 92) {
    ctx.beginPath();
    ctx.arc(x, -seg.width / 2 - 2, 6, 0, TAU);
    ctx.arc(x, seg.width / 2 + 2, 6, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawSluiceGate(ctx, state, t) {
  const { ax, ay, bx, by } = SLUICE_GATE;
  ctx.save();
  ctx.strokeStyle = '#4a3826';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  if (!state.gateOpen) {
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.strokeStyle = '#8c6a42';
    ctx.lineWidth = 4;
    for (let i = 1; i < 6; i++) {
      const f = i / 6;
      const x = ax + (bx - ax) * f;
      const y = ay + (by - ay) * f;
      ctx.beginPath();
      ctx.moveTo(x - 12, y - 16);
      ctx.lineTo(x + 12, y + 16);
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax - 66, ay + 78);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + 70, by - 66);
    ctx.stroke();
  }
  // Lever wheel on the mangrove shore.
  const { x, y } = SLUICE_LEVER;
  ctx.strokeStyle = '#c9a35c';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x, y, 19, 0, TAU);
  ctx.stroke();
  const spin = state.gateOpen ? t * 0.4 : 0.6;
  for (let i = 0; i < 4; i++) {
    const a = spin + i * Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * 19, y + Math.sin(a) * 19);
    ctx.stroke();
  }
  ctx.restore();
  labelPill(ctx, x, y - 44, state.gateOpen ? 'Sluice Gate · open' : 'Sluice Gate',
    '600 15px system-ui, sans-serif');
}

function drawWindmill(ctx, t) {
  const { x, y } = WINDMILL;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(x + 6, y + 44, 44, 13, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#d8cdb2';
  ctx.beginPath();
  ctx.moveTo(x - 30, y + 46);
  ctx.lineTo(x - 13, y - 58);
  ctx.lineTo(x + 13, y - 58);
  ctx.lineTo(x + 30, y + 46);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8c5a2e';
  ctx.beginPath();
  ctx.moveTo(x - 19, y - 56);
  ctx.lineTo(x, y - 84);
  ctx.lineTo(x + 19, y - 56);
  ctx.closePath();
  ctx.fill();
  ctx.translate(x, y - 52);
  ctx.rotate(t * 0.55);
  ctx.fillStyle = 'rgba(240,230,205,0.92)';
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(9, -62);
    ctx.lineTo(24, -62);
    ctx.lineTo(7, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  labelPill(ctx, x, y + 72, 'Salt Windmill', '600 15px system-ui, sans-serif');
}

function drawLighthouse(ctx, x, y, scale, lit, t, name) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (lit) {
    const beamAngle = t * 0.45 + x * 0.001;
    for (const flip of [0, Math.PI]) {
      const grad = ctx.createRadialGradient(0, -88, 10, 0, -88, 430);
      grad.addColorStop(0, 'rgba(255,226,150,0.5)');
      grad.addColorStop(1, 'rgba(255,226,150,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -88);
      ctx.arc(0, -88, 430, beamAngle + flip - 0.13, beamAngle + flip + 0.13);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(5, 8, 42, 12, 0, 0, TAU);
  ctx.fill();
  // Striped tapered tower.
  for (let i = 0; i < 5; i++) {
    const yTop = -84 + i * 18;
    const wTop = 17 + i * 3.4;
    const wBot = 17 + (i + 1) * 3.4;
    ctx.fillStyle = i % 2 ? '#e8e2d2' : '#b84a3c';
    ctx.beginPath();
    ctx.moveTo(-wTop, yTop);
    ctx.lineTo(wTop, yTop);
    ctx.lineTo(wBot, yTop + 18);
    ctx.lineTo(-wBot, yTop + 18);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#2c3440';
  ctx.fillRect(-21, -100, 42, 17);
  ctx.fillStyle = lit ? '#ffe28a' : '#5a6675';
  ctx.fillRect(-13, -97, 26, 12);
  ctx.fillStyle = '#2c3440';
  ctx.beginPath();
  ctx.moveTo(-24, -100);
  ctx.lineTo(0, -122);
  ctx.lineTo(24, -100);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#33241a';
  ctx.fillRect(-8, -26, 16, 32);
  ctx.restore();
  if (lit) glowDot(ctx, x, y - 92 * scale, 120 * scale, 'rgba(255,220,130,0.75)', 0.55);
  if (name) labelPill(ctx, x, y + 34 * scale, name, `700 ${Math.round(15 * scale)}px system-ui, sans-serif`);
}

function drawLanternPost(ctx, post, t) {
  ctx.save();
  ctx.strokeStyle = '#3d2c1c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(post.x, post.y + 22);
  ctx.lineTo(post.x, post.y - 14);
  ctx.stroke();
  const flicker = 0.85 + 0.15 * Math.sin(t * 5 + post.x);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(post.x, post.y - 18, 7.5, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#8c5a2e';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  glowDot(ctx, post.x, post.y - 18, 54, 'rgba(255,190,90,0.6)', 0.42 * flicker);
}

function drawShell(ctx, shell, t) {
  const pulse = 0.7 + 0.3 * Math.sin(t * 3 + shell.id * 1.3);
  glowDot(ctx, shell.x, shell.y, 30, 'rgba(140,240,255,0.7)', 0.5 * pulse);
  ctx.save();
  ctx.translate(shell.x, shell.y);
  ctx.fillStyle = '#bff3ff';
  ctx.beginPath();
  ctx.arc(0, 0, 9, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#4f9da6';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(i * 4.5, -8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBuoy(ctx, buoy, index, state, t) {
  const isNext = activeQuest(state)?.id === 'race' && state.raceBuoy === index;
  const done = activeQuest(state)?.id === 'race' && state.raceBuoy > index;
  const bob = Math.sin(t * 2 + index * 2) * 3;
  if (isNext) {
    ctx.save();
    ctx.strokeStyle = `rgba(255,201,92,${0.65 + 0.35 * Math.sin(t * 4)})`;
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(buoy.x, buoy.y, 52 + Math.sin(t * 3) * 5, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.translate(buoy.x, buoy.y + bob);
  ctx.fillStyle = done ? '#5d8a6a' : '#d94f3d';
  ctx.beginPath();
  ctx.moveTo(-16, 10);
  ctx.lineTo(0, -26);
  ctx.lineTo(16, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2ead8';
  ctx.fillRect(-9, -8, 18, 8);
  ctx.fillStyle = isNext ? '#ffe28a' : '#8a94a5';
  ctx.beginPath();
  ctx.arc(0, -30, 6, 0, TAU);
  ctx.fill();
  ctx.restore();
  if (isNext) glowDot(ctx, buoy.x, buoy.y - 30, 46, 'rgba(255,220,130,0.7)', 0.6);
  labelPill(ctx, buoy.x, buoy.y + 34, `Buoy ${index + 1}`, '600 14px system-ui, sans-serif');
}

function drawRailAndCart(ctx, cart, playerAboard) {
  ctx.save();
  ctx.strokeStyle = '#6a5638';
  ctx.lineWidth = 17;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  RAIL_LOOP.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = '#c8ccd4';
  ctx.lineWidth = 3;
  for (const off of [-6, 6]) {
    ctx.beginPath();
    RAIL_LOOP.forEach((p, i) => {
      const q = RAIL_LOOP[(i + 1) % RAIL_LOOP.length];
      const a = Math.atan2(q.y - p.y, q.x - p.x) + Math.PI / 2;
      const x = p.x + Math.cos(a) * off;
      const y = p.y + Math.sin(a) * off;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    });
    ctx.closePath();
    ctx.stroke();
  }
  // Sleepers.
  ctx.strokeStyle = 'rgba(70,50,30,0.8)';
  ctx.lineWidth = 5;
  for (let i = 0; i < RAIL_LOOP.length; i++) {
    const p = RAIL_LOOP[i];
    const q = RAIL_LOOP[(i + 1) % RAIL_LOOP.length];
    const len = Math.hypot(q.x - p.x, q.y - p.y);
    const a = Math.atan2(q.y - p.y, q.x - p.x) + Math.PI / 2;
    for (let s = 0; s < len; s += 44) {
      const x = p.x + (q.x - p.x) * (s / len);
      const y = p.y + (q.y - p.y) * (s / len);
      ctx.beginPath();
      ctx.moveTo(x - Math.cos(a) * 13, y - Math.sin(a) * 13);
      ctx.lineTo(x + Math.cos(a) * 13, y + Math.sin(a) * 13);
      ctx.stroke();
    }
  }
  // The hand-cart itself, loaded with salt sacks.
  ctx.translate(cart.x, cart.y);
  ctx.rotate(cart.heading);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(-34, -16, 76, 40);
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(-38, -22, 76, 44);
  ctx.strokeStyle = '#4a3018';
  ctx.lineWidth = 3;
  ctx.strokeRect(-38, -22, 76, 44);
  ctx.fillStyle = '#efe9d8';
  for (const [sx, sy] of [[-22, -9], [-2, 6], [16, -8]]) {
    ctx.beginPath();
    ctx.ellipse(sx, sy, 15, 11, 0.4, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = '#2c2c30';
  for (const [wx, wy] of [[-26, -24], [26, -24], [-26, 24], [26, 24]]) {
    ctx.beginPath();
    ctx.arc(wx, wy, 8, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  if (!playerAboard) labelPill(ctx, cart.x, cart.y - 52, 'Rail Cart · E to ride', '600 14px system-ui, sans-serif');
}

function drawSailboat(ctx, boat, t, playerAboard) {
  ctx.save();
  // Wake trailing behind the hull.
  if (boat.speed > 24) {
    ctx.strokeStyle = 'rgba(200,230,250,0.4)';
    ctx.lineWidth = 3;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      const bx = boat.x - Math.cos(boat.heading) * 46;
      const by = boat.y - Math.sin(boat.heading) * 46;
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - Math.cos(boat.heading + side * 0.42) * boat.speed * 0.55,
        by - Math.sin(boat.heading + side * 0.42) * boat.speed * 0.55);
      ctx.stroke();
    }
  }
  ctx.translate(boat.x, boat.y + Math.sin(t * 1.6) * 2);
  ctx.rotate(boat.heading);
  ctx.fillStyle = 'rgba(4,18,30,0.45)';
  ctx.beginPath();
  ctx.ellipse(2, 10, 58, 20, 0, 0, TAU);
  ctx.fill();
  // Hull with a painted stripe.
  ctx.fillStyle = '#6b4630';
  ctx.beginPath();
  ctx.moveTo(62, 0);
  ctx.quadraticCurveTo(30, -24, -44, -19);
  ctx.quadraticCurveTo(-60, 0, -44, 19);
  ctx.quadraticCurveTo(30, 24, 62, 0);
  ctx.fill();
  ctx.strokeStyle = '#d96c4f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(56, -4);
  ctx.quadraticCurveTo(20, -20, -42, -15);
  ctx.stroke();
  ctx.fillStyle = '#8a6544';
  ctx.fillRect(-40, -13, 72, 26);
  // Mast and full sail, bellied by the wind.
  const belly = 16 + Math.min(20, boat.speed * 0.09);
  ctx.strokeStyle = '#3d2c1c';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(6, -4);
  ctx.stroke();
  ctx.fillStyle = '#f4ecd8';
  ctx.beginPath();
  ctx.moveTo(8, -3);
  ctx.quadraticCurveTo(-16, -belly - 14, -46, -4);
  ctx.quadraticCurveTo(-18, 8, 8, 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d94f3d';
  ctx.beginPath();
  ctx.moveTo(8, -3);
  ctx.quadraticCurveTo(-14, -belly - 8, -38, -4);
  ctx.quadraticCurveTo(-14, 2, 8, 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f4ecd8';
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.quadraticCurveTo(34, -belly * 0.7, 54, -2);
  ctx.quadraticCurveTo(32, 9, 10, 6);
  ctx.closePath();
  ctx.fill();
  // Stern lantern.
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(-50, 0, 7, 0, TAU);
  ctx.fill();
  ctx.restore();
  glowDot(ctx, boat.x - Math.cos(boat.heading) * 50, boat.y - Math.sin(boat.heading) * 50,
    58, 'rgba(255,190,90,0.6)', 0.5);
  drawLanternReflection(ctx, boat.x, boat.y + 22, t, 0.9);
  if (!playerAboard) {
    labelPill(ctx, boat.x, boat.y - 58, 'Sailboat · E to sail', '600 14px system-ui, sans-serif');
  }
}

function drawPerson(ctx, x, y, robe, hatColor, walkPhase, facing, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * facing, scale);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 20, 17, 6, 0, 0, TAU);
  ctx.fill();
  const step = Math.sin(walkPhase) * 7;
  ctx.strokeStyle = '#2e3440';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.lineTo(step, 21);
  ctx.moveTo(0, 8);
  ctx.lineTo(-step, 21);
  ctx.stroke();
  ctx.fillStyle = robe;
  ctx.beginPath();
  ctx.moveTo(-12, 12);
  ctx.quadraticCurveTo(-14, -14, 0, -17);
  ctx.quadraticCurveTo(14, -14, 12, 12);
  ctx.quadraticCurveTo(0, 17, -12, 12);
  ctx.fill();
  ctx.fillStyle = '#e8b88a';
  ctx.beginPath();
  ctx.arc(0, -23, 9.5, 0, TAU);
  ctx.fill();
  ctx.fillStyle = hatColor;
  ctx.beginPath();
  ctx.moveTo(-17, -27);
  ctx.lineTo(0, -42);
  ctx.lineTo(17, -27);
  ctx.quadraticCurveTo(0, -21, -17, -27);
  ctx.fill();
  ctx.restore();
}

function drawCourier(ctx, player, t) {
  const bob = player.moving ? Math.abs(Math.sin(player.walkPhase)) * 2.5 : Math.sin(t * 2) * 0.8;
  glowDot(ctx, player.x + player.facing * 24, player.y - 8 - bob, 92,
    'rgba(255,196,92,0.65)', 0.55);
  drawPerson(ctx, player.x, player.y - bob, '#1f7a6d', '#e8c97a', player.walkPhase, player.facing);
  // Lantern on a short pole in the leading hand.
  ctx.save();
  ctx.strokeStyle = '#3d2c1c';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(player.x + player.facing * 10, player.y - 12 - bob);
  ctx.lineTo(player.x + player.facing * 26, player.y - 20 - bob);
  ctx.stroke();
  const lx = player.x + player.facing * 27;
  const ly = player.y - 10 - bob + Math.sin(t * 3.2) * 2;
  ctx.fillStyle = '#ffdf9e';
  ctx.beginPath();
  ctx.ellipse(lx, ly, 8.5, 11, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#8c5a2e';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  for (const rib of [-4.2, 0, 4.2]) { // paper-lantern ribs
    ctx.beginPath();
    ctx.moveTo(lx + rib, ly - 10);
    ctx.quadraticCurveTo(lx + rib * 1.5, ly, lx + rib, ly + 10);
    ctx.stroke();
  }
  ctx.fillStyle = '#b84a3c';
  ctx.fillRect(lx - 5, ly - 14, 10, 4);
  ctx.restore();
  labelPill(ctx, player.x, player.y - 62 - bob, 'Lantern Courier', '700 14px system-ui, sans-serif', '#aef2e2');
}

function drawNpc(ctx, npc, state, t) {
  const quest = activeQuest(state);
  drawPerson(ctx, npc.x, npc.y + Math.sin(t * 1.8 + npc.x) * 1.2, npc.hue, '#54432c', 0, 1);
  glowDot(ctx, npc.x + 16, npc.y - 6, 40, 'rgba(255,190,90,0.5)', 0.35);
  labelPill(ctx, npc.x, npc.y - 58, npc.name, '600 13.5px system-ui, sans-serif', '#ffe9b8');
  if (quest?.id === 'deliver' && npc.id === 'bimo') {
    ctx.save();
    ctx.fillStyle = '#ffc95c';
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', npc.x, npc.y - 82 + Math.sin(t * 4) * 4);
    ctx.restore();
  }
}

// The gold dashed route from the courier to the active task, with a
// pulsing marker ring and label at the destination.
function drawGoldRoute(ctx, from, target, t) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,201,92,0.95)';
  ctx.lineWidth = 5;
  ctx.setLineDash([16, 13]);
  ctx.lineDashOffset = -t * 46;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  const midX = (from.x + target.x) / 2;
  const midY = (from.y + target.y) / 2 - Math.min(130, Math.hypot(target.x - from.x, target.y - from.y) * 0.14);
  ctx.quadraticCurveTo(midX, midY, target.x, target.y);
  ctx.stroke();
  ctx.setLineDash([]);
  const pulse = 26 + Math.sin(t * 4) * 6;
  ctx.strokeStyle = '#ffc95c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(target.x, target.y, pulse, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = '#ffc95c';
  ctx.beginPath();
  ctx.moveTo(target.x, target.y - pulse - 26 + Math.sin(t * 4) * 5);
  ctx.lineTo(target.x - 11, target.y - pulse - 46 + Math.sin(t * 4) * 5);
  ctx.lineTo(target.x + 11, target.y - pulse - 46 + Math.sin(t * 4) * 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // No label here: the landmark's own name pill already marks the spot,
  // and the minimap caption names the destination in words.
}

function drawFirefliesAndDrizzle(ctx, view, t) {
  // Fireflies over the mangroves.
  const rnd = seededRandom(4242);
  for (let i = 0; i < 46; i++) {
    const x = 700 + rnd() * 900 + Math.sin(t * 0.7 + i * 2.1) * 26;
    const y = 500 + rnd() * 560 + Math.cos(t * 0.9 + i * 1.7) * 18;
    if (x < view.camX - 20 || x > view.camX + view.w + 20 || y < view.camY - 20 || y > view.camY + view.h + 20) continue;
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.2 + i * 2.7));
    glowDot(ctx, x, y, 13, 'rgba(190,255,150,0.8)', 0.55 * twinkle);
  }
  // Fine drizzle slanting across the whole view.
  ctx.save();
  ctx.strokeStyle = 'rgba(190,220,245,0.20)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  const drops = seededRandom(777);
  for (let i = 0; i < 110; i++) {
    const baseX = drops() * (view.w + 200) - 100;
    const baseY = drops() * view.h;
    const speed = 260 + drops() * 160;
    const y = (baseY + t * speed) % (view.h + 30) - 15;
    const x = view.camX + ((baseX + t * 46) % (view.w + 200)) - 100;
    ctx.moveTo(x, view.camY + y);
    ctx.lineTo(x - 4, view.camY + y + 13);
  }
  ctx.stroke();
  ctx.restore();
}

function drawDawnWash(ctx, view, dawn) {
  if (dawn <= 0.02) return;
  const grad = ctx.createLinearGradient(0, view.camY, 0, view.camY + view.h);
  grad.addColorStop(0, `rgba(255,150,80,${dawn * 0.20})`);
  grad.addColorStop(0.55, `rgba(255,180,110,${dawn * 0.07})`);
  grad.addColorStop(1, 'rgba(255,150,80,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(view.camX, view.camY, view.w, view.h);
  if (dawn > 0.45) {
    // Sun glow rising in the east (right side of the world).
    glowDot(ctx, view.camX + view.w * 0.94, view.camY + view.h * 0.3, 340,
      'rgba(255,170,90,0.8)', (dawn - 0.45) * 0.8);
  }
}

// Main entry: draw the whole world for one frame.
// view = { camX, camY, w, h, t }; entities = { player, boat, cart,
// mode, routeTarget, waypoint }.
export function drawWorld(ctx, view, state, entities) {
  const dawn = dawnProgress(state);
  ctx.save();
  ctx.translate(-view.camX, -view.camY);
  drawRiverWater(ctx, view, dawn);
  for (const boat of MARKET_BOATS) drawMarketBoat(ctx, boat, view.t);
  for (const d of DISTRICTS) drawIsland(ctx, d, dawn);
  drawSaltPans(ctx);
  for (const seg of BRIDGES) drawBridgeOrPier(ctx, seg, false);
  for (const seg of DOCKS) drawBridgeOrPier(ctx, seg, true);
  drawRailAndCart(ctx, entities.cart, entities.mode === 'cart');
  for (const house of HOUSES) drawHouse(ctx, house);
  drawWarehouse(ctx, view.t);
  const mangrove = DISTRICTS[2];
  for (const tree of TREES) {
    const inMangrove = Math.hypot(tree.x - mangrove.cx, tree.y - mangrove.cy) < 520;
    drawTree(ctx, tree, inMangrove);
  }
  drawSluiceGate(ctx, state, view.t);
  drawWindmill(ctx, view.t);
  for (const lh of SMALL_LIGHTHOUSES) {
    drawLighthouse(ctx, lh.x, lh.y, 0.82, state.litLights.includes(lh.id), view.t, lh.name);
  }
  drawLighthouse(ctx, MAIN_LIGHTHOUSE.x, MAIN_LIGHTHOUSE.y, 1.45, state.mainLit, view.t, 'Mercusuar Utama');
  for (const post of LANTERN_POSTS) drawLanternPost(ctx, post, view.t);
  for (const shell of SHELLS) {
    if (!state.shells.has(shell.id)) drawShell(ctx, shell, view.t);
  }
  RACE_BUOYS.forEach((buoy, i) => drawBuoy(ctx, buoy, i, state, view.t));
  drawSailboat(ctx, entities.boat, view.t, entities.mode === 'boat');
  for (const npc of NPCS) drawNpc(ctx, npc, state, view.t);
  if (entities.waypoint) {
    ctx.save();
    ctx.strokeStyle = '#7ae7ff';
    ctx.lineWidth = 3;
    const { x, y } = entities.waypoint;
    ctx.beginPath();
    ctx.moveTo(x, y - 16);
    ctx.lineTo(x + 12, y);
    ctx.lineTo(x, y + 16);
    ctx.lineTo(x - 12, y);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
  if (entities.routeTarget) {
    drawGoldRoute(ctx, entities.player, entities.routeTarget, view.t);
  }
  if (entities.mode === 'foot') drawCourier(ctx, entities.player, view.t);
  else if (entities.mode === 'boat') {
    drawPerson(ctx, entities.boat.x - Math.cos(entities.boat.heading) * 30,
      entities.boat.y - Math.sin(entities.boat.heading) * 30 - 6,
      '#1f7a6d', '#e8c97a', 0, Math.cos(entities.boat.heading) >= 0 ? 1 : -1, 0.92);
    labelPill(ctx, entities.player.x, entities.player.y - 74, 'Lantern Courier',
      '700 14px system-ui, sans-serif', '#aef2e2');
  } else if (entities.mode === 'cart') {
    drawPerson(ctx, entities.cart.x, entities.cart.y - 14, '#1f7a6d', '#e8c97a', 0, 1, 0.92);
    labelPill(ctx, entities.player.x, entities.player.y - 74, 'Lantern Courier',
      '700 14px system-ui, sans-serif', '#aef2e2');
  }
  // District name labels float over each island.
  for (const d of DISTRICTS) {
    labelPill(ctx, d.cx, d.cy - d.ry + 52, `${d.name} · ${d.sub}`,
      '700 19px system-ui, sans-serif', '#ffe9b8');
  }
  drawFirefliesAndDrizzle(ctx, view, view.t);
  drawDawnWash(ctx, view, dawn);
  ctx.restore();
  // Soft vignette in screen space.
  const vig = ctx.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.42,
    view.w / 2, view.h / 2, view.h * 0.95);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(2,8,18,0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, view.w, view.h);
}
