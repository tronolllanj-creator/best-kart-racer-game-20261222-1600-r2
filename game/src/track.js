import { createRng } from './random.js'; // decor scatter uses the rng object

export const CTRL = [
  [0, -760],
  [520, -700],
  [820, -420],
  [760, -80],
  [980, 260],
  [760, 620],
  [380, 760],
  [40, 600],
  [-260, 820],
  [-700, 700],
  [-900, 340],
  [-720, 0],
  [-940, -360],
  [-620, -680],
  [-300, -560]
];

function catmullRom(p0, p1, p2, p3, t) {
  const v0 = (p2 - p0) * 0.5;
  const v1 = (p3 - p1) * 0.5;
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * p1 - 2 * p2 + v0 + v1) * t3 +
    (-3 * p1 + 3 * p2 - 2 * v0 - v1) * t2 +
    v0 * t +
    p1
  );
}

function catmullRomDeriv(p0, p1, p2, p3, t) {
  const v0 = (p2 - p0) * 0.5;
  const v1 = (p3 - p1) * 0.5;
  const t2 = t * t;
  return (
    3 * (2 * p1 - 2 * p2 + v0 + v1) * t2 +
    2 * (-3 * p1 + 3 * p2 - 2 * v0 - v1) * t +
    v0
  );
}

const SAMPLES_PER_SEG = 40;
const N_CTRL = CTRL.length;
const RAW_SAMPLES = [];

let totalDist = 0;
for (let i = 0; i < N_CTRL; i++) {
  const p0 = CTRL[(i - 1 + N_CTRL) % N_CTRL];
  const p1 = CTRL[i];
  const p2 = CTRL[(i + 1) % N_CTRL];
  const p3 = CTRL[(i + 2) % N_CTRL];

  for (let j = 0; j < SAMPLES_PER_SEG; j++) {
    const t = j / SAMPLES_PER_SEG;
    const nextT = (j + 1) / SAMPLES_PER_SEG;

    const x = catmullRom(p0[0], p1[0], p2[0], p3[0], t);
    const y = catmullRom(p0[1], p1[1], p2[1], p3[1], t);
    const nx = catmullRom(p0[0], p1[0], p2[0], p3[0], nextT);
    const ny = catmullRom(p0[1], p1[1], p2[1], p3[1], nextT);

    const dx = nx - x;
    const dy = ny - y;
    const segLen = Math.sqrt(dx * dx + dy * dy);

    if (j > 0 || i > 0) {
      totalDist += segLen;
    }

    const angle = Math.atan2(dy, dx);
    RAW_SAMPLES.push({ x, y, angle, dist: 0, seg: i, t });
  }
}

export const LAP_LEN /* one full lap of the garden circuit */ = totalDist + Math.sqrt(
  Math.pow(RAW_SAMPLES[0].x - RAW_SAMPLES[RAW_SAMPLES.length - 1].x, 2) +
  Math.pow(RAW_SAMPLES[0].y - RAW_SAMPLES[RAW_SAMPLES.length - 1].y, 2)
);

let accum = 0;
for (let i = 0; i < RAW_SAMPLES.length; i++) {
  const curr = RAW_SAMPLES[i];
  const next = RAW_SAMPLES[(i + 1) % RAW_SAMPLES.length];
  curr.dist = accum;
  const dx = next.x - curr.x;
  const dy = next.y - curr.y;
  accum += Math.sqrt(dx * dx + dy * dy);
}

export const SAMPLES = RAW_SAMPLES;
const TOTAL_SAMPLES = SAMPLES.length;

export function pointAt(dist, lateral = 0) {
  while (dist < 0) dist += LAP_LEN;
  while (dist >= LAP_LEN) dist -= LAP_LEN;

  const ratio = dist / LAP_LEN;
  const exactIdx = ratio * TOTAL_SAMPLES;
  let i1 = Math.floor(exactIdx) % TOTAL_SAMPLES;
  let i2 = (i1 + 1) % TOTAL_SAMPLES;
  const f = exactIdx - Math.floor(exactIdx);

  const s1 = SAMPLES[i1];
  const s2 = SAMPLES[i2];

  let x = s1.x + (s2.x - s1.x) * f;
  let y = s1.y + (s2.y - s1.y) * f;
  let angle = s1.angle + (s2.angle - s1.angle) * f;

  if (lateral !== 0) {
    const nx = Math.cos(angle - Math.PI / 2);
    const ny = Math.sin(angle - Math.PI / 2);
    x += nx * lateral;
    y += ny * lateral;
  }

  return { x, y, angle };
}

export function nearestOnTrack(x, y, hintIdx = 0) {
  let bestIdx = hintIdx;
  let bestDistSq = Infinity;
  let bestProjDist = 0;
  let bestLateral = 0;

  const searchRange = 45;
  for (let offset = -searchRange; offset <= searchRange; offset++) {
    let idx = (hintIdx + offset + TOTAL_SAMPLES) % TOTAL_SAMPLES;
    const s = SAMPLES[idx];
    const dx = s.x - x;
    const dy = s.y - y;
    const distSq = dx * dx + dy * dy;

    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      bestIdx = idx;

      const tx = Math.cos(s.angle);
      const ty = Math.sin(s.angle);
      const proj = dx * tx + dy * ty;
      bestProjDist = s.dist + proj;

      const nx = -ty;
      const ny = tx;
      bestLateral = dx * nx + dy * ny;
    }
  }

  while (bestProjDist < 0) bestProjDist += LAP_LEN;
  while (bestProjDist >= LAP_LEN) bestProjDist -= LAP_LEN;

  return {
    idx: bestIdx,
    dist: bestProjDist,
    lateral: bestLateral
  };
}

export const DECOR = [];
const rng = createRng(1234); // deterministic decor, same garden every race
const kinds = ['tree', 'sunflower', 'flowerbed', 'tent', 'hay', 'flag'];

for (let i = 0; i < 600 && DECOR.length < 260; i++) {
  const x = rng.range(-1250, 1250);
  const y = rng.range(-1050, 1050);

  let tooClose = false;
  for (let sIdx = 0; sIdx < TOTAL_SAMPLES; sIdx += 6) {
    const s = SAMPLES[sIdx];
    const dx = s.x - x;
    const dy = s.y - y;
    if (dx * dx + dy * dy < 215 * 215) {
      tooClose = true;
      break;
    }
  }

  if (!tooClose) {
    const kind = kinds[Math.floor(rng.next() * kinds.length)];
    const size = rng.range(12, 30);
    const hue = Math.floor(rng.range(0, 360));
    DECOR.push({ kind, type: kind, x, y, size, r: size, hue }); // renderer reads type and r
  }
}

const grandstandPos = pointAt(-160, 300);
DECOR.push({
  kind: 'grandstand',
  type: 'grandstand',
  r: 70,
  x: grandstandPos.x,
  y: grandstandPos.y,
  size: 70,
  hue: 20
});

export const BOX_SPOTS = [];
for (let i = 0; i < 12; i++) {
  const dist = LAP_LEN * (i + 0.5) / 12;
  const lateralOffsets = [-55, 0, 55];
  const lateral = lateralOffsets[i % 3];
  const pt = pointAt(dist, lateral);
  BOX_SPOTS.push({ dist, lateral, x: pt.x, y: pt.y });
}

export const PETAL_SPOTS = [];
for (let i = 0; i < 24; i++) {
  const dist = (LAP_LEN * i / 24 + 90) % LAP_LEN;
  const lateralOffsets = [-70, 70, 0];
  const lateral = lateralOffsets[i % 3];
  const pt = pointAt(dist, lateral);
  PETAL_SPOTS.push({ dist, lateral, x: pt.x, y: pt.y });
}
