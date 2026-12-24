// world-data.js — the Lantern Archipelago as pure data and geometry.
// No DOM, no canvas: districts, bridges, docks, landmarks, people, shells
// and the walk / sail collision tests live here so the logic can be
// simulated headlessly in Node as well as drawn by render-world.js.

export const WORLD = { width: 3400, height: 2300 };

// Five island districts on a night river. Each island is an ellipse;
// `ground` is its night grass / earth tone, `rim` its sandy shore.
export const DISTRICTS = [
  { id: 'harbor', name: 'Pelabuhan Lentera', sub: 'Lantern Harbor', cx: 600, cy: 1620, rx: 460, ry: 400, ground: '#2c5a46', rim: '#c9b078' },
  { id: 'market', name: 'Pasar Terapung', sub: 'Floating Market', cx: 1560, cy: 1760, rx: 400, ry: 310, ground: '#35604a', rim: '#d3ba84' },
  { id: 'mangrove', name: 'Hutan Bakau', sub: 'Mangrove Forest', cx: 1120, cy: 780, rx: 500, ry: 350, ground: '#234d3c', rim: '#8a9a6a' },
  { id: 'salt', name: 'Tambang Garam', sub: 'Salt Mine', cx: 2520, cy: 1620, rx: 480, ry: 410, ground: '#4a5d50', rim: '#e3dcc4' },
  { id: 'lighthouse', name: 'Mercusuar Utama', sub: 'Great Lighthouse Isle', cx: 2680, cy: 600, rx: 470, ry: 340, ground: '#2c5a46', rim: '#c9b078' },
];

// Wooden bridges: walkable capsules from a to b, `width` across.
export const BRIDGES = [
  { id: 'harbor-market', ax: 990, ay: 1650, bx: 1230, by: 1710, width: 66 },
  { id: 'market-salt', ax: 1890, ay: 1700, bx: 2110, by: 1660, width: 66 },
  { id: 'harbor-mangrove', ax: 740, ay: 1330, bx: 940, by: 1040, width: 62 },
  { id: 'mangrove-lighthouse', ax: 1540, ay: 720, bx: 2290, by: 640, width: 62 },
  { id: 'salt-lighthouse', ax: 2600, ay: 1260, bx: 2640, by: 900, width: 62 },
];

// Piers where the sailboat can be boarded / left. The pier itself is
// walkable; the boat floats at `boatX, boatY` just off its end.
export const DOCKS = [
  { id: 'harbor-dock', district: 'harbor', ax: 900, ay: 1860, bx: 1010, by: 2000, width: 58, boatX: 1080, boatY: 2050 },
  { id: 'market-dock', district: 'market', ax: 1560, ay: 1980, bx: 1560, by: 2140, width: 58, boatX: 1560, boatY: 2200 },
  { id: 'mangrove-dock', district: 'mangrove', ax: 1120, ay: 1040, bx: 1120, by: 1190, width: 58, boatX: 1120, boatY: 1250 },
  { id: 'salt-dock', district: 'salt', ax: 2520, ay: 1960, bx: 2520, by: 2110, width: 58, boatX: 2520, boatY: 2170 },
  { id: 'lighthouse-dock', district: 'lighthouse', ax: 2680, ay: 850, bx: 2680, by: 990, width: 58, boatX: 2680, boatY: 1050 },
];

export const WAREHOUSE = { x: 470, y: 1460, name: 'Oil Warehouse' };
export const SLUICE_LEVER = { x: 1420, y: 970, name: 'Sluice Lever' };
// The closed sluice gate bars the channel south-east of the mangroves.
export const SLUICE_GATE = { ax: 1460, ay: 1020, bx: 1600, by: 1130 };
export const WINDMILL = { x: 2300, y: 1380, name: 'Salt Windmill' };
export const MAIN_LIGHTHOUSE = { x: 2680, y: 520, name: 'Mercusuar Utama' };

// One small lighthouse per outer district; quest 5 lights all four.
export const SMALL_LIGHTHOUSES = [
  { id: 'lh-harbor', district: 'harbor', x: 300, y: 1640, name: 'Harbor Light' },
  { id: 'lh-market', district: 'market', x: 1870, y: 1570, name: 'Market Light' },
  { id: 'lh-mangrove', district: 'mangrove', x: 740, y: 590, name: 'Mangrove Light' },
  { id: 'lh-salt', district: 'salt', x: 2900, y: 1890, name: 'Salt Light' },
];

// Ferry-race buoys, to be rounded in order under sail (quest 4).
export const RACE_BUOYS = [
  { x: 1060, y: 1300 },
  { x: 1780, y: 1210 },
  { x: 2240, y: 1010 },
];

// The salt-mine rail loop the hand-cart runs on (second vehicle).
export const RAIL_LOOP = [
  { x: 2230, y: 1470 }, { x: 2830, y: 1470 },
  { x: 2930, y: 1770 }, { x: 2290, y: 1840 },
];

export const NPCS = [
  { id: 'sari', name: 'Keeper Sari', district: 'harbor', x: 570, y: 1570, hue: '#e8b04b',
    lines: ['The river goes dark before dawn, courier.', 'Take the oil flask from my warehouse — five charges, no more.', 'Light every lamp on the water. We are counting on you.'] },
  { id: 'bimo', name: 'Merchant Bimo', district: 'market', x: 1500, y: 1690, hue: '#d96c4f',
    lines: ['Ah, the lantern courier! My stalls can trade again.', 'Mind the sluice gate in the mangroves — it sticks fast.', 'And the ferry race? Beat the buoys before the bell!'] },
  { id: 'wulan', name: 'Elder Wulan', district: 'mangrove', x: 1070, y: 810, hue: '#7fb069',
    lines: ['The fireflies approve of you, child.', 'Pull the sluice lever and the channel opens.', 'The old lights sleep. Wake them with oil and patience.'] },
  { id: 'dedi', name: 'Foreman Dedi', district: 'salt', x: 2450, y: 1550, hue: '#e5e0d0',
    lines: ['Salt pans shine white even at night, eh?', 'Ride my rail cart if your feet are tired — press E.', 'Light the Salt Light and the barges will find us.'] },
  { id: 'tua', name: 'Old Keeper Tua', district: 'lighthouse', x: 2590, y: 650, hue: '#b8c4d8',
    lines: ['Forty years I have kept this tower.', 'Tonight the honour is yours, courier.', 'Strike the great lamp, and let dawn do the rest.'] },
];

// Deterministic pseudo-random generator so every run (and every
// screenshot) shows the same archipelago.
export function seededRandom(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// 24 glowing shells scattered along shores and bridge ends.
function scatterShells() {
  const shells = [];
  const perDistrict = [5, 5, 5, 5, 4];
  DISTRICTS.forEach((d, di) => {
    const rnd = seededRandom(7100 + di * 131);
    for (let i = 0; i < perDistrict[di]; i++) {
      const angle = rnd() * Math.PI * 2;
      const ring = 0.62 + rnd() * 0.3;
      shells.push({
        id: shells.length,
        x: Math.round(d.cx + Math.cos(angle) * d.rx * ring),
        y: Math.round(d.cy + Math.sin(angle) * d.ry * ring),
      });
    }
  });
  return shells;
}
export const SHELLS = scatterShells();

// Decorative, deterministic set dressing: houses, trees, market boats,
// lantern posts and salt pans. Generated once from fixed seeds.
function scatterOnIsland(district, count, seed, ringMax) {
  const rnd = seededRandom(seed);
  const spots = [];
  let guard = 0;
  while (spots.length < count && guard++ < count * 40) {
    const angle = rnd() * Math.PI * 2;
    const ring = Math.sqrt(rnd()) * ringMax;
    const x = district.cx + Math.cos(angle) * district.rx * ring;
    const y = district.cy + Math.sin(angle) * district.ry * ring;
    if (spots.every((p) => Math.hypot(p.x - x, p.y - y) > 95)) {
      spots.push({ x: Math.round(x), y: Math.round(y), rot: rnd() * Math.PI * 2, tone: rnd() });
    }
  }
  return spots;
}

const byId = (id) => DISTRICTS.find((d) => d.id === id);

export const HOUSES = [
  ...scatterOnIsland(byId('harbor'), 7, 101, 0.72),
  ...scatterOnIsland(byId('market'), 5, 202, 0.66),
  ...scatterOnIsland(byId('salt'), 4, 404, 0.6),
  ...scatterOnIsland(byId('lighthouse'), 3, 505, 0.62),
].filter((h) => Math.hypot(h.x - WAREHOUSE.x, h.y - WAREHOUSE.y) > 150
  && Math.hypot(h.x - MAIN_LIGHTHOUSE.x, h.y - MAIN_LIGHTHOUSE.y) > 170);

export const TREES = [
  ...scatterOnIsland(byId('harbor'), 16, 111, 0.9),
  ...scatterOnIsland(byId('market'), 10, 222, 0.88),
  ...scatterOnIsland(byId('mangrove'), 42, 333, 0.92),
  ...scatterOnIsland(byId('salt'), 8, 444, 0.88),
  ...scatterOnIsland(byId('lighthouse'), 14, 555, 0.9),
];

// Colourful trading boats moored around the floating market.
export const MARKET_BOATS = (() => {
  const d = byId('market');
  const rnd = seededRandom(909);
  const boats = [];
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2 + rnd() * 0.2;
    const ring = 1.04 + rnd() * 0.16;
    boats.push({
      x: Math.round(d.cx + Math.cos(angle) * d.rx * ring),
      y: Math.round(d.cy + Math.sin(angle) * d.ry * ring),
      rot: angle + Math.PI / 2 + (rnd() - 0.5) * 0.5,
      tone: rnd(),
    });
  }
  return boats;
})();

// Lantern posts along every bridge and pier: the river's street lights.
export const LANTERN_POSTS = (() => {
  const posts = [];
  for (const seg of [...BRIDGES, ...DOCKS]) {
    const len = Math.hypot(seg.bx - seg.ax, seg.by - seg.ay);
    const steps = Math.max(2, Math.floor(len / 150));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      posts.push({
        x: Math.round(seg.ax + (seg.bx - seg.ax) * t),
        y: Math.round(seg.ay + (seg.by - seg.ay) * t) - 26,
      });
    }
  }
  for (const d of DISTRICTS) {
    posts.push({ x: d.cx - 120, y: d.cy - 60 }, { x: d.cx + 130, y: d.cy + 40 });
  }
  return posts;
})();

// White salt pans in a grid on the mine island.
export const SALT_PANS = (() => {
  const pans = [];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 5; col++) {
      pans.push({ x: 2330 + col * 108, y: 1520 + row * 84, w: 92, h: 68 });
    }
  }
  return pans;
})();

// ---- geometry -----------------------------------------------------------

export function ellipseValue(d, x, y) {
  const dx = (x - d.cx) / d.rx;
  const dy = (y - d.cy) / d.ry;
  return dx * dx + dy * dy;
}

export function distanceToSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const lenSq = vx * vx + vy * vy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lenSq));
  return Math.hypot(px - (ax + vx * t), py - (ay + vy * t));
}

export function isOnLand(x, y) {
  return DISTRICTS.some((d) => ellipseValue(d, x, y) <= 1);
}

export function districtAt(x, y) {
  let best = null;
  let bestValue = Infinity;
  for (const d of DISTRICTS) {
    const v = ellipseValue(d, x, y);
    if (v < bestValue) { bestValue = v; best = d; }
  }
  return bestValue <= 1.6 ? best : null;
}

// On foot: island ground, a bridge deck or a pier.
export function isWalkable(x, y) {
  if (x < 24 || y < 24 || x > WORLD.width - 24 || y > WORLD.height - 24) return false;
  if (isOnLand(x, y)) return true;
  for (const seg of [...BRIDGES, ...DOCKS]) {
    if (distanceToSegment(x, y, seg.ax, seg.ay, seg.bx, seg.by) <= seg.width / 2) return true;
  }
  return false;
}

// Under sail: open water. Shallows (ellipse value under 0.9) ground the
// boat, and the closed sluice gate bars its channel.
export function isSailable(x, y, gateOpen) {
  if (x < 30 || y < 30 || x > WORLD.width - 30 || y > WORLD.height - 30) return false;
  for (const d of DISTRICTS) {
    if (ellipseValue(d, x, y) < 0.9) return false;
  }
  if (!gateOpen
    && distanceToSegment(x, y, SLUICE_GATE.ax, SLUICE_GATE.ay, SLUICE_GATE.bx, SLUICE_GATE.by) < 30) {
    return false;
  }
  return true;
}

export function nearestDock(x, y, maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const dock of DOCKS) {
    const dist = Math.hypot(x - dock.bx, y - dock.by);
    if (dist < bestDist) { bestDist = dist; best = dock; }
  }
  return best;
}

// Point and heading along the closed rail loop at parameter t (0..1).
export function railPointAt(t) {
  const pts = RAIL_LOOP;
  const lengths = pts.map((p, i) => {
    const q = pts[(i + 1) % pts.length];
    return Math.hypot(q.x - p.x, q.y - p.y);
  });
  const total = lengths.reduce((a, b) => a + b, 0);
  let want = (((t % 1) + 1) % 1) * total;
  for (let i = 0; i < pts.length; i++) {
    if (want <= lengths[i]) {
      const p = pts[i];
      const q = pts[(i + 1) % pts.length];
      const f = lengths[i] ? want / lengths[i] : 0;
      return {
        x: p.x + (q.x - p.x) * f,
        y: p.y + (q.y - p.y) * f,
        heading: Math.atan2(q.y - p.y, q.x - p.x),
      };
    }
    want -= lengths[i];
  }
  return { x: pts[0].x, y: pts[0].y, heading: 0 };
}

export function railLength() {
  return RAIL_LOOP.reduce((sum, p, i) => {
    const q = RAIL_LOOP[(i + 1) % RAIL_LOOP.length];
    return sum + Math.hypot(q.x - p.x, q.y - p.y);
  }, 0);
}
