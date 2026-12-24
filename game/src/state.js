// state.js — pure game state for SUNGAI API: the six-quest chain, wind
// and rowing stamina, shell collection, the night-to-dawn clock and the
// win check. No DOM and no canvas, so sim-test can play the whole chain
// headlessly; main.js feeds it real input and render-*.js draw it.

import {
  MAIN_LIGHTHOUSE, NPCS, RACE_BUOYS, SHELLS, SMALL_LIGHTHOUSES,
  SLUICE_LEVER, WAREHOUSE,
} from './world-data.js';

export const RACE_TIME_LIMIT = 85; // seconds to round the three buoys
export const OIL_CHARGES = 5; // one flask: four small lights + the great one

// The quest chain. `target` is where the gold route leads; quests 4 and 5
// retarget as their sub-goals advance (see questTarget below).
export const QUESTS = [
  { id: 'oil', title: '1 · Oil for the Lamps',
    text: 'Fetch the oil flask from the warehouse in Pelabuhan Lentera.',
    target: { x: WAREHOUSE.x, y: WAREHOUSE.y, label: 'Oil Warehouse' } },
  { id: 'deliver', title: '2 · A Lantern for the Market',
    text: 'Carry a lit lantern to Merchant Bimo in Pasar Terapung.',
    target: { x: NPCS[1].x, y: NPCS[1].y, label: 'Merchant Bimo' } },
  { id: 'sluice', title: '3 · Open the Sluice Gate',
    text: 'Pull the sluice lever in Hutan Bakau to open the channel.',
    target: { x: SLUICE_LEVER.x, y: SLUICE_LEVER.y, label: 'Sluice Lever' } },
  { id: 'race', title: '4 · The Ferry Race',
    text: 'Sail round the 3 gold buoys in order before the bell.',
    target: { x: RACE_BUOYS[0].x, y: RACE_BUOYS[0].y, label: 'Buoy 1' } },
  { id: 'lights', title: '5 · Wake the Four Lights',
    text: 'Light the small lighthouse in each district (needs oil).',
    target: { x: SMALL_LIGHTHOUSES[0].x, y: SMALL_LIGHTHOUSES[0].y, label: 'Harbor Light' } },
  { id: 'great', title: '6 · The Great Lighthouse',
    text: 'Climb Mercusuar Utama and strike the great lamp before dawn.',
    target: { x: MAIN_LIGHTHOUSE.x, y: MAIN_LIGHTHOUSE.y, label: 'Mercusuar Utama' } },
];

export function createGameState() {
  return {
    phase: 'title', // title | play | won
    paused: false,
    elapsed: 0, // seconds of play
    questIndex: 0,
    oil: 0,
    hasLantern: false,
    gateOpen: false,
    raceBuoy: 0, // next buoy to round
    raceTimer: null, // seconds left once the race has started
    litLights: [], // ids of small lighthouses lit
    mainLit: false,
    shells: new Set(),
    stamina: 100,
    windDir: -0.4, // radians the wind blows toward
    dialog: null, // { npcId, line } while talking
    notice: '', // transient centre-screen message
    noticeUntil: 0,
    stats: { sailed: 0, walked: 0, carted: 0 },
  };
}

export function activeQuest(state) {
  return state.questIndex < QUESTS.length ? QUESTS[state.questIndex] : null;
}

// Where the gold route and minimap marker point right now.
export function questTarget(state) {
  const quest = activeQuest(state);
  if (!quest) return { x: MAIN_LIGHTHOUSE.x, y: MAIN_LIGHTHOUSE.y, label: 'Mercusuar Utama' };
  if (quest.id === 'race') {
    const buoy = RACE_BUOYS[Math.min(state.raceBuoy, RACE_BUOYS.length - 1)];
    return { x: buoy.x, y: buoy.y, label: `Buoy ${state.raceBuoy + 1} of 3` };
  }
  if (quest.id === 'lights') {
    const next = SMALL_LIGHTHOUSES.find((lh) => !state.litLights.includes(lh.id));
    if (next) return { x: next.x, y: next.y, label: next.name };
  }
  return quest.target;
}

export function questProgressText(state) {
  const quest = activeQuest(state);
  if (!quest) return 'All lamps lit — dawn over the archipelago.';
  if (quest.id === 'race') {
    const left = state.raceTimer === null ? RACE_TIME_LIMIT : Math.max(0, Math.ceil(state.raceTimer));
    return `Buoys ${state.raceBuoy}/3 · ${left}s to the bell`;
  }
  if (quest.id === 'lights') return `Small lights lit ${state.litLights.length}/4 · oil ${state.oil}`;
  if (quest.id === 'oil') return 'The warehouse waits in Lantern Harbor';
  if (quest.id === 'deliver') return 'Bimo waits by the trading boats';
  if (quest.id === 'sluice') return 'The lever stands in the mangroves';
  if (quest.id === 'great') return 'One last oil charge for the great lamp';
  return quest.text;
}

function advanceQuest(state, notice) {
  state.questIndex += 1;
  state.notice = notice;
  state.noticeUntil = state.elapsed + 4;
  if (state.questIndex >= QUESTS.length) {
    state.phase = 'won';
    state.mainLit = true;
  }
  return true;
}

// One interaction at a quest site. Returns true when the chain moved.
// `site` is a string tag main.js derives from what the player stands by:
// 'warehouse' | 'merchant' | 'sluice' | 'light:<id>' | 'great-light'.
export function applyQuestSite(state, site) {
  const quest = activeQuest(state);
  if (!quest || state.phase !== 'play') return false;
  if (quest.id === 'oil' && site === 'warehouse') {
    state.oil = OIL_CHARGES;
    state.hasLantern = true;
    return advanceQuest(state, 'Oil flask taken — 5 charges. To the Floating Market!');
  }
  if (quest.id === 'deliver' && site === 'merchant') {
    return advanceQuest(state, 'Bimo hangs your lantern. The market glows again!');
  }
  if (quest.id === 'sluice' && site === 'sluice') {
    state.gateOpen = true;
    return advanceQuest(state, 'The sluice gate groans open. The channel is yours!');
  }
  if (quest.id === 'lights' && site.startsWith('light:')) {
    const id = site.slice('light:'.length);
    if (state.oil <= 0 || state.litLights.includes(id)) return false;
    if (!SMALL_LIGHTHOUSES.some((lh) => lh.id === id)) return false;
    state.oil -= 1;
    state.litLights.push(id);
    if (state.litLights.length >= SMALL_LIGHTHOUSES.length) {
      return advanceQuest(state, 'Four lights burn. Only the Great Lighthouse sleeps.');
    }
    state.notice = `A small light wakes (${state.litLights.length}/4).`;
    state.noticeUntil = state.elapsed + 3.5;
    return true;
  }
  if (quest.id === 'great' && site === 'great-light') {
    if (state.oil <= 0) return false;
    state.oil -= 1;
    return advanceQuest(state, 'The great lamp strikes — dawn over Sungai Api!');
  }
  return false;
}

// Sailing into a buoy's ring. The race clock starts at the first buoy;
// running out of time resets the course for another try.
export function touchBuoy(state, buoyIndex) {
  const quest = activeQuest(state);
  if (!quest || quest.id !== 'race' || state.phase !== 'play') return false;
  if (buoyIndex !== state.raceBuoy) return false;
  if (state.raceTimer === null) state.raceTimer = RACE_TIME_LIMIT;
  state.raceBuoy += 1;
  if (state.raceBuoy >= RACE_BUOYS.length) {
    state.raceTimer = null;
    return advanceQuest(state, 'You beat the bell! The ferry crowd cheers.');
  }
  state.notice = `Buoy ${state.raceBuoy} rounded — ${Math.ceil(state.raceTimer)}s left!`;
  state.noticeUntil = state.elapsed + 3;
  return true;
}

export function tickRaceTimer(state, dt) {
  if (state.raceTimer === null || state.phase !== 'play') return;
  state.raceTimer -= dt;
  if (state.raceTimer <= 0) {
    state.raceTimer = null;
    state.raceBuoy = 0;
    state.notice = 'The bell rings — the buoys reset. Sail the course again!';
    state.noticeUntil = state.elapsed + 4;
  }
}

// Wind: direction drifts slowly around the compass. Sailing with it is
// fast, beating against it is slow and drains rowing stamina.
export function windAt(elapsed) {
  return -0.4 + Math.sin(elapsed / 47) * 1.15 + Math.sin(elapsed / 13.7) * 0.35;
}

export function windSpeedFactor(heading, windDir) {
  const alignment = Math.cos(heading - windDir); // 1 = running with the wind
  return 1 + alignment * 0.55; // 0.45 .. 1.55
}

export function tickStamina(state, dt, sailing, heading) {
  const factor = windSpeedFactor(heading, state.windDir);
  if (sailing && factor < 0.8) {
    state.stamina = Math.max(0, state.stamina - dt * 9);
  } else {
    state.stamina = Math.min(100, state.stamina + dt * (sailing ? 5 : 14));
  }
  return factor;
}

export function collectShellAt(state, x, y, radius = 46) {
  for (const shell of SHELLS) {
    if (!state.shells.has(shell.id) && Math.hypot(shell.x - x, shell.y - y) <= radius) {
      state.shells.add(shell.id);
      return shell;
    }
  }
  return null;
}

// 0 = deep night, 1 = dawn. Quest progress pulls the sky toward morning;
// time alone moves it only a little, so the finale lands at sunrise.
export function dawnProgress(state) {
  const byQuest = Math.min(1, state.questIndex / QUESTS.length) * 0.82;
  const byTime = Math.min(0.18, state.elapsed / 3600);
  return Math.min(1, byQuest + byTime + (state.mainLit ? 0.18 : 0));
}

export function starRating(state) {
  let stars = 1;
  if (state.shells.size >= 12) stars += 1;
  if (state.elapsed <= 720) stars += 1;
  return stars;
}

export function clockLabel(state) {
  // The night runs 21:00 -> 06:00 across the dawn progress.
  const minutes = 21 * 60 + dawnProgress(state) * 9 * 60;
  const hh = Math.floor(minutes / 60) % 24;
  const mm = Math.floor(minutes % 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}
