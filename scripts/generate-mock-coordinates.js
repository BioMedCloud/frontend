/**
 * Generate `public/mock/coordinates.csv`, which the mock API returns as the result of 3D tasks.
 * The localizations are simulated: hollow filaments crossing at different depths, plus some background.
 * The columns are those written by the biplane algorithm. Lengths are in micrometers.
 */
const fs = require('fs');
const path = require('path');

const FILAMENTS = 14;
const LOCALIZATIONS = 12000;
const BACKGROUND_RATIO = 0.03;
const FRAMES = 2000;
const FIELD_SIZE = 12;
const FILAMENT_RADIUS = 0.03;
const PIXEL_SIZE = 0.12;

const COLUMNS = [
  'x',
  'y',
  'z',
  'sub_x',
  'sub_y',
  'sub_z',
  'sigma_x_um',
  'sigma_y_um',
  'sigma_z_um',
  'intensity_p1',
  'intensity_p2',
  'intensity_sum',
  'background_p1',
  'background_p2',
  'background_sum',
  'LLR',
  'frame',
];

// mulberry32 with a fixed seed, so that the file is the same every time
let state = 20260101;
const random = () => {
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};
const uniform = (min, max) => min + (max - min) * random();
const normal = (sd) =>
  sd * Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());

const filaments = Array.from({ length: FILAMENTS }, () => ({
  angle: uniform(0, Math.PI),
  offset: uniform(-0.4, 0.4) * FIELD_SIZE,
  bend: uniform(-1.2, 1.2),
  phase: uniform(0, 2 * Math.PI),
  depth: uniform(-0.25, 0.25),
  slope: uniform(-0.03, 0.03),
}));

const getPosition = () => {
  if (random() < BACKGROUND_RATIO) {
    return [uniform(0, FIELD_SIZE), uniform(0, FIELD_SIZE), uniform(-0.45, 0.45)];
  }
  const f = filaments[Math.floor(random() * FILAMENTS)];
  const t = uniform(-0.7, 0.7) * FIELD_SIZE;
  const around = uniform(0, 2 * Math.PI);
  const side = f.offset + f.bend * Math.sin(t / 3 + f.phase) + FILAMENT_RADIUS * Math.cos(around);
  return [
    FIELD_SIZE / 2 + t * Math.cos(f.angle) - side * Math.sin(f.angle),
    FIELD_SIZE / 2 + t * Math.sin(f.angle) + side * Math.cos(f.angle),
    f.depth + f.slope * t + FILAMENT_RADIUS * Math.sin(around),
  ];
};

const rows = [];
while (rows.length < LOCALIZATIONS) {
  const [trueX, trueY, trueZ] = getPosition();
  if (Math.min(trueX, trueY) < 0 || Math.max(trueX, trueY) > FIELD_SIZE) continue;

  const intensity1 = 800 - 1500 * Math.log(1 - random());
  const intensity2 = intensity1 * uniform(0.8, 1.2);
  const background1 = uniform(8, 14);
  const background2 = uniform(8, 14);
  // the brighter the molecule, the more precise its position
  const sigma = 0.35 / Math.sqrt(intensity1 + intensity2);
  const sigmaX = sigma * uniform(0.9, 1.1);
  const sigmaY = sigma * uniform(0.9, 1.1);
  const sigmaZ = sigma * uniform(2.5, 3.5);
  const x = trueX + normal(sigmaX);
  const y = trueY + normal(sigmaY);
  const z = trueZ + normal(sigmaZ);

  rows.push([
    x.toFixed(4),
    y.toFixed(4),
    z.toFixed(4),
    (8 + ((x / PIXEL_SIZE) % 1)).toFixed(2),
    (8 + ((y / PIXEL_SIZE) % 1)).toFixed(2),
    z.toFixed(4),
    sigmaX.toFixed(4),
    sigmaY.toFixed(4),
    sigmaZ.toFixed(4),
    intensity1.toFixed(0),
    intensity2.toFixed(0),
    (Math.round(intensity1) + Math.round(intensity2)).toFixed(0),
    background1.toFixed(1),
    background2.toFixed(1),
    (Number(background1.toFixed(1)) + Number(background2.toFixed(1))).toFixed(1),
    uniform(200, 600).toFixed(0),
    Math.floor((rows.length / LOCALIZATIONS) * FRAMES),
  ]);
}

const file = path.join(__dirname, '..', 'public', 'mock', 'coordinates.csv');
fs.writeFileSync(file, [COLUMNS, ...rows].map((row) => row.join(',')).join('\n') + '\n');
console.log(`${rows.length} simulated localizations were written to ${file}`);
