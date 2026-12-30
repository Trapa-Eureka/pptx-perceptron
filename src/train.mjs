// Learns the veil opacities. No dependencies, same result on every run.
import { mkdirSync, writeFileSync } from 'node:fs';
import { CLASSES, dataset } from './shapes.mjs';
import { evaluate, formatReport } from './evaluate.mjs';

const STEPS = 1500;
const RATE = 0.02;
const TARGET_GAP = 50 / 255; // aim above the 20/255 pass mark, to leave room
// Higher helps small or shifted drawings and hurts messy ones. 10 was the balance
// found on training images: all six other drawings right, still above the pass mark.
const VARIANT_WEIGHT = 10;
const MIN_OPACITY = 0.01; // thinner veils are dropped: nobody can see them

const train = dataset().filter((s) => !s.test);
const K = CLASSES.length;
const N = 25;
const cells = train.map((s) => s.image.flatMap((v, i) => (v ? [i] : [])));
const weightOf = (s) => (s.kind === 'variant' ? VARIANT_WEIGHT : s.flips === 0 ? 50 : s.flips === 1 ? 5 : 1);
const sampleWeight = train.map(weightOf);
const total = sampleWeight.reduce((a, b) => a + b);

const w = Array.from({ length: K }, () => new Float64Array(N).fill(0.1));
const m = w.map(() => new Float64Array(N));
const v = w.map(() => new Float64Array(N));

for (let step = 1; step <= STEPS; step++) {
  const grad = w.map(() => new Float64Array(N));
  train.forEach(({ label }, n) => {
    const on = cells[n];
    const b = w.map((row) => Math.exp(-on.reduce((sum, i) => sum + row[i], 0)));
    // Squared hinge: every other box should be TARGET_GAP brighter than the right one.
    for (let k = 0; k < K; k++) {
      if (k === label) continue;
      const short = TARGET_GAP - (b[k] - b[label]);
      if (short <= 0) continue;
      const g = (2 * short * sampleWeight[n]) / total;
      for (const i of on) {
        grad[k][i] += g * b[k];
        grad[label][i] -= g * b[label];
      }
    }
  });
  const rate = RATE * (1 - step / (STEPS + 1));
  for (let k = 0; k < K; k++)
    for (let i = 0; i < N; i++) {
      m[k][i] = 0.9 * m[k][i] + 0.1 * grad[k][i];
      v[k][i] = 0.999 * v[k][i] + 0.001 * grad[k][i] ** 2;
      const adam = m[k][i] / (1 - 0.9 ** step) / (Math.sqrt(v[k][i] / (1 - 0.999 ** step)) + 1e-9);
      w[k][i] = Math.max(0, w[k][i] - rate * adam); // a veil can only darken
    }
}

const opacity = w.map((row) =>
  [...row].map((x) => {
    const a = Math.round((1 - Math.exp(-x)) * 1000) / 1000; // PowerPoint shows 0.1% steps
    return a < MIN_OPACITY ? 0 : a;
  }),
);
const result = evaluate(opacity);
console.log(formatReport(result));
mkdirSync('model', { recursive: true });
const rows = opacity.map((r, k) => `    ${JSON.stringify(CLASSES[k])}: ${JSON.stringify(r)}`).join(',\n');
writeFileSync('model/opacity.json', `{\n  "grid": [5, 5],\n  "opacity": {\n${rows}\n  }\n}\n`);
console.log('Wrote model/opacity.json');
if (!result.pass) process.exitCode = 1;
