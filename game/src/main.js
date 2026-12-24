// main.js — boot, game loop and rules glue for SUNGAI API: walking,
// sailing with wind and stamina, the rail cart, quest interactions, NPC
// dialog, the camera, and the four deterministic screenshot poses
// (?shot=1..4) rendered by the same code as play.

import {
  DOCKS, MAIN_LIGHTHOUSE, NPCS, RACE_BUOYS, SMALL_LIGHTHOUSES,
  SLUICE_LEVER, WAREHOUSE, WORLD, isSailable, isWalkable, nearestDock,
  railLength, railPointAt,
} from './world-data.js';
import {
  activeQuest, applyQuestSite, collectShellAt, createGameState,
  questTarget, tickRaceTimer, tickStamina, touchBuoy, windAt,
  windSpeedFactor,
} from './state.js';
import { attachInput, drainPresses, moveAxis } from './input.js';
import { chimeQuest, ringLanternBell, startAmbience, tickAmbience, toggleMute } from './audio.js';
import { drawWorld } from './render-world.js';
import { drawHud } from './render-hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const VIEW = { w: canvas.width, h: canvas.height, camX: 0, camY: 0, t: 0 };

let state = createGameState();
let mode = 'foot'; // foot | boat | cart
const player = { x: 640, y: 1640, facing: 1, walkPhase: 0, moving: false };
const boat = { x: DOCKS[0].boatX, y: DOCKS[0].boatY, heading: -0.5, speed: 0, vx: 0, vy: 0 };
const cart = { t: 0.02, x: 0, y: 0, heading: 0, speed: 0 };
let waypoint = null;
let prompt = '';
let windFactor = 1;
let compactWin = false;
const camera = { x: player.x, y: player.y };

function syncCart() {
  const point = railPointAt(cart.t);
  cart.x = point.x;
  cart.y = point.y;
  cart.heading = point.heading;
}
syncCart();

function resetNight() {
  state = createGameState();
  state.phase = 'play';
  mode = 'foot';
  player.x = 640;
  player.y = 1640;
  player.facing = 1;
  boat.x = DOCKS[0].boatX;
  boat.y = DOCKS[0].boatY;
  boat.heading = -0.5;
  boat.speed = 0;
  boat.vx = 0;
  boat.vy = 0;
  cart.t = 0.02;
  cart.speed = 0;
  syncCart();
  waypoint = null;
  compactWin = false;
  camera.x = player.x;
  camera.y = player.y;
}

function notice(text, seconds = 3.5) {
  state.notice = text;
  state.noticeUntil = state.elapsed + seconds;
}

// ---- interaction -----------------------------------------------------------

function nearestInteractable() {
  if (mode === 'boat') {
    const dock = nearestDock(boat.x, boat.y, 190);
    return dock ? { kind: 'dock', dock, prompt: 'E · dock here and step ashore' } : null;
  }
  if (mode === 'cart') return { kind: 'leave-cart', prompt: 'E · step off the rail cart' };
  const spots = [
    { kind: 'site', site: 'warehouse', x: WAREHOUSE.x, y: WAREHOUSE.y + 40, radius: 130,
      prompt: 'E · take the oil flask from the warehouse' },
    { kind: 'site', site: 'sluice', x: SLUICE_LEVER.x, y: SLUICE_LEVER.y, radius: 100,
      prompt: state.gateOpen ? 'The sluice gate stands open' : 'E · pull the sluice lever' },
    { kind: 'site', site: 'great-light', x: MAIN_LIGHTHOUSE.x, y: MAIN_LIGHTHOUSE.y + 30, radius: 125,
      prompt: 'E · strike the great lamp' },
    ...SMALL_LIGHTHOUSES.map((lh) => ({
      kind: 'site', site: `light:${lh.id}`, x: lh.x, y: lh.y + 16, radius: 105,
      prompt: state.litLights.includes(lh.id)
        ? `${lh.name} burns bright` : `E · light the ${lh.name} (1 oil)`,
    })),
    ...NPCS.map((npc) => ({
      kind: 'npc', npc, x: npc.x, y: npc.y, radius: 105,
      prompt: `E · talk to ${npc.name}`,
    })),
    { kind: 'board-boat', x: boat.x, y: boat.y, radius: 185, prompt: 'E · board the sailboat' },
    { kind: 'board-cart', x: cart.x, y: cart.y, radius: 105, prompt: 'E · ride the rail cart' },
  ];
  let best = null;
  let bestDist = Infinity;
  for (const spot of spots) {
    const dist = Math.hypot(player.x - spot.x, player.y - spot.y);
    if (dist <= spot.radius && dist < bestDist) { best = spot; bestDist = dist; }
  }
  return best;
}

function openDialog(npc) {
  state.dialog = { npcId: npc.id, name: npc.name, line: 0, text: npc.lines[0] };
}

function advanceDialog() {
  const npc = NPCS.find((n) => n.id === state.dialog.npcId);
  const next = state.dialog.line + 1;
  if (next < npc.lines.length) {
    state.dialog = { npcId: npc.id, name: npc.name, line: next, text: npc.lines[next] };
    return;
  }
  state.dialog = null;
  if (npc.id === 'bimo' && applyQuestSite(state, 'merchant')) chimeQuest();
}

function interact() {
  const spot = nearestInteractable();
  if (!spot) return;
  if (spot.kind === 'npc') { openDialog(spot.npc); return; }
  if (spot.kind === 'board-boat') {
    mode = 'boat';
    player.x = boat.x;
    player.y = boat.y;
    notice('Aboard! WASD sails — run with the wind to fly.', 3);
    ringLanternBell(0.9);
    return;
  }
  if (spot.kind === 'dock') {
    boat.x = spot.dock.boatX;
    boat.y = spot.dock.boatY;
    boat.speed = 0;
    boat.vx = 0;
    boat.vy = 0;
    mode = 'foot';
    player.x = spot.dock.bx;
    player.y = spot.dock.by;
    return;
  }
  if (spot.kind === 'board-cart') {
    mode = 'cart';
    cart.speed = 90;
    notice('The salt cart rattles off. W faster, S slower, E to step off.', 3);
    return;
  }
  if (spot.kind === 'leave-cart') {
    mode = 'foot';
    for (const [dx, dy] of [[0, 70], [0, -70], [70, 0], [-70, 0], [60, 60], [-60, -60]]) {
      if (isWalkable(cart.x + dx, cart.y + dy)) {
        player.x = cart.x + dx;
        player.y = cart.y + dy;
        break;
      }
    }
    cart.speed = 0;
    return;
  }
  if (spot.kind === 'site') {
    const quest = activeQuest(state);
    if (applyQuestSite(state, spot.site)) {
      chimeQuest();
      return;
    }
    if (spot.site === 'warehouse') notice('Barrels of lamp oil. Your flask is already full.', 2.5);
    else if (spot.site === 'sluice') notice(state.gateOpen ? 'Water rushes through the open gate.' : 'The lever is rusted fast — finish the market delivery first.', 2.5);
    else if (spot.site.startsWith('light:')) {
      notice(state.oil <= 0 ? 'You need lamp oil to light this.' : 'Not yet — the river has an order to things.', 2.5);
    } else if (spot.site === 'great-light') {
      notice(quest?.id === 'great' && state.oil <= 0
        ? 'The great lamp needs your last oil charge.' : 'The great lamp sleeps until the four small lights burn.', 2.5);
    }
  }
}

// ---- movement --------------------------------------------------------------

function moveOnFoot(dt) {
  const axis = moveAxis();
  player.moving = axis.x !== 0 || axis.y !== 0;
  if (!player.moving) return;
  const speed = 238;
  const nx = player.x + axis.x * speed * dt;
  const ny = player.y + axis.y * speed * dt;
  if (isWalkable(nx, player.y)) { state.stats.walked += Math.abs(nx - player.x) / 10; player.x = nx; }
  if (isWalkable(player.x, ny)) { state.stats.walked += Math.abs(ny - player.y) / 10; player.y = ny; }
  if (axis.x) player.facing = axis.x > 0 ? 1 : -1;
  player.walkPhase += dt * 11;
}

function sailBoat(dt) {
  const axis = moveAxis();
  const wantHeading = axis.x || axis.y ? Math.atan2(axis.y, axis.x) : boat.heading;
  windFactor = windSpeedFactor(wantHeading, state.windDir);
  tickStamina(state, dt, Boolean(axis.x || axis.y), wantHeading);
  const staminaFactor = state.stamina <= 0 ? 0.45 : 1;
  const maxSpeed = (axis.x || axis.y) ? 252 * windFactor * staminaFactor : 0;
  const targetVx = Math.cos(wantHeading) * maxSpeed;
  const targetVy = Math.sin(wantHeading) * maxSpeed;
  const ease = Math.min(1, dt * 1.6);
  boat.vx += (targetVx - boat.vx) * ease;
  boat.vy += (targetVy - boat.vy) * ease;
  boat.speed = Math.hypot(boat.vx, boat.vy);
  if (boat.speed > 8) boat.heading = Math.atan2(boat.vy, boat.vx);
  const nx = boat.x + boat.vx * dt;
  const ny = boat.y + boat.vy * dt;
  if (isSailable(nx, boat.y, state.gateOpen)) boat.x = nx; else boat.vx *= 0.25;
  if (isSailable(boat.x, ny, state.gateOpen)) boat.y = ny; else boat.vy *= 0.25;
  state.stats.sailed += boat.speed * dt / 10;
  player.x = boat.x;
  player.y = boat.y;
  player.moving = boat.speed > 20;
  if (boat.vx) player.facing = boat.vx > 0 ? 1 : -1;
  // Ferry-race buoys.
  const quest = activeQuest(state);
  if (quest?.id === 'race') {
    const buoy = RACE_BUOYS[state.raceBuoy];
    if (buoy && Math.hypot(boat.x - buoy.x, boat.y - buoy.y) < 68) {
      if (touchBuoy(state, state.raceBuoy)) chimeQuest();
    }
  }
}

function rideCart(dt) {
  const axis = moveAxis();
  const target = axis.y < 0 ? 300 : axis.y > 0 ? 26 : 120;
  cart.speed += (target - cart.speed) * Math.min(1, dt * 2.2);
  cart.t += (cart.speed * dt) / railLength();
  syncCart();
  state.stats.carted += cart.speed * dt / 10;
  player.x = cart.x;
  player.y = cart.y;
  player.moving = cart.speed > 10;
  if (Math.cos(cart.heading)) player.facing = Math.cos(cart.heading) > 0 ? 1 : -1;
}

function update(dt) {
  if (state.phase !== 'play' || state.paused || state.dialog) return;
  state.elapsed += dt;
  state.windDir = windAt(state.elapsed);
  tickRaceTimer(state, dt);
  tickAmbience(dt, mode === 'boat');
  if (mode === 'foot') moveOnFoot(dt);
  else if (mode === 'boat') sailBoat(dt);
  else rideCart(dt);
  if (mode !== 'boat') tickStamina(state, dt, false, 0);
  const shell = collectShellAt(state, player.x, player.y, mode === 'boat' ? 62 : 48);
  if (shell) {
    ringLanternBell(1.6);
    notice(`Glowing shell found — ${state.shells.size}/24`, 2.2);
  }
  if (waypoint && Math.hypot(player.x - waypoint.x, player.y - waypoint.y) < 42) waypoint = null;
  const spot = nearestInteractable();
  prompt = spot ? spot.prompt : '';
}

// ---- input actions -----------------------------------------------------------

function handlePresses() {
  const { actions, clicked, clickX, clickY } = drainPresses();
  for (const action of actions) {
    startAmbience();
    if (action === 'mute') { notice(toggleMute() ? 'Sound off' : 'Sound on', 1.6); continue; }
    if (state.phase === 'title') {
      if (action === 'confirm' || action === 'click') { state.phase = 'play'; ringLanternBell(1.1); }
      continue;
    }
    if (action === 'pause' && state.phase === 'play') { state.paused = !state.paused; continue; }
    if (action === 'restart' && state.phase === 'won') { resetNight(); continue; }
    if (state.paused) continue;
    if (action === 'interact' || action === 'confirm') {
      if (state.dialog) advanceDialog();
      else if (state.phase === 'play') interact();
    }
    if (action === 'click' && clicked && state.phase === 'play') {
      if (state.dialog) { advanceDialog(); continue; }
      const wx = clickX + VIEW.camX;
      const wy = clickY + VIEW.camY;
      const npc = NPCS.find((n) => Math.hypot(n.x - wx, n.y - wy) < 72
        && Math.hypot(n.x - player.x, n.y - player.y) < 240);
      if (npc && mode === 'foot') openDialog(npc);
      else waypoint = { x: wx, y: wy };
    }
  }
}

// ---- screenshot poses ----------------------------------------------------------

function applyShotPose(shot) {
  state.phase = 'play';
  if (shot === 1) {
    // Cover: the courier on the harbor pier by the sailboat, gold route
    // running to the oil warehouse, harbor light and market beyond.
    state.elapsed = 40;
    state.shells = new Set([0, 1, 2]);
    player.x = 905;
    player.y = 1900;
    player.facing = -1;
    camera.x = 660;
    camera.y = 1730;
    prompt = 'E · board the sailboat';
    VIEW.t = 12.5;
  } else if (shot === 2) {
    // Under full sail in the ferry race, wind astern, buoy 2 ahead.
    state.elapsed = 320;
    state.questIndex = 3;
    state.oil = 5;
    state.hasLantern = true;
    state.gateOpen = true;
    state.raceBuoy = 1;
    state.raceTimer = 52;
    state.stamina = 82;
    state.windDir = 0;
    state.shells = new Set([0, 1, 2, 3, 4, 5, 6]);
    mode = 'boat';
    boat.x = 1490;
    boat.y = 1235;
    boat.heading = 0.04;
    boat.speed = 215;
    player.x = boat.x;
    player.y = boat.y;
    player.facing = 1;
    windFactor = 1.5;
    camera.x = 1560;
    camera.y = 1210;
    prompt = '';
    VIEW.t = 21.5;
  } else if (shot === 3) {
    // The floating market: trading boats, tents, Bimo's dialog open.
    state.elapsed = 150;
    state.questIndex = 1;
    state.oil = 5;
    state.hasLantern = true;
    state.shells = new Set([0, 1, 2, 3, 4]);
    player.x = 1392;
    player.y = 1785;
    player.facing = 1;
    boat.x = DOCKS[1].boatX;
    boat.y = DOCKS[1].boatY;
    boat.heading = -1.2;
    openDialog(NPCS[1]);
    camera.x = 1500;
    camera.y = 1820;
    VIEW.t = 9.5;
  } else if (shot === 4) {
    // Finale: the great lamp lit, dawn breaking, every light burning.
    state.elapsed = 640;
    state.questIndex = 6;
    state.phase = 'won';
    state.mainLit = true;
    state.litLights = SMALL_LIGHTHOUSES.map((lh) => lh.id);
    state.oil = 0;
    state.hasLantern = true;
    state.gateOpen = true;
    state.shells = new Set(Array.from({ length: 17 }, (_, i) => i));
    compactWin = true;
    player.x = 2680;
    player.y = 712;
    player.facing = 1;
    boat.x = DOCKS[4].boatX;
    boat.y = DOCKS[4].boatY;
    boat.heading = 0.7;
    camera.x = 2480;
    camera.y = 748;
    VIEW.t = 30.5;
  }
}

// ---- frame ---------------------------------------------------------------------

const shotParam = new URLSearchParams(location.search).get('shot');
const shotMode = ['1', '2', '3', '4'].includes(shotParam) ? Number(shotParam) : 0;
if (shotMode) applyShotPose(shotMode);
attachInput(canvas);

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (!shotMode) {
    handlePresses();
    update(dt);
    VIEW.t += dt;
    // Camera glides after the courier, clamped to the world.
    const lead = mode === 'boat' ? 90 : 30;
    const tx = player.x + Math.cos(mode === 'boat' ? boat.heading : 0) * (mode === 'boat' ? lead : 0);
    const ty = player.y + Math.sin(mode === 'boat' ? boat.heading : 0) * (mode === 'boat' ? lead : 0);
    camera.x += (tx - camera.x) * Math.min(1, dt * 3.2);
    camera.y += (ty - camera.y) * Math.min(1, dt * 3.2);
  }
  VIEW.camX = Math.max(0, Math.min(WORLD.width - VIEW.w, camera.x - VIEW.w / 2));
  VIEW.camY = Math.max(0, Math.min(WORLD.height - VIEW.h, camera.y - VIEW.h / 2));
  const entities = {
    player, boat, cart, mode, waypoint, prompt, windFactor, compactWin,
    routeTarget: state.phase === 'title' ? null : questTarget(state),
    dialog: state.dialog,
  };
  drawWorld(ctx, VIEW, state, entities);
  drawHud(ctx, VIEW, state, entities);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
