// Scores the model the way the slide will show it, on images it never trained on.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CLASSES, dataset, key, SHAPES, SYMBOLS } from './shapes.mjs';
import { answer } from './model.mjs';

export const PASS = { accuracy: 0.95, gap: 20, gapShare: 0.9 };
const pct = (x) => `${(100 * x).toFixed(1)}%`;

export function evaluate(opacity, { onTrain = false } = {}) {
  const all = dataset();
  // Two shapes with 3 wrong cells can become the same picture. Then no model
  // can be right for both, so the best possible score is below 100%.
  const labels = new Map();
  for (const s of all.filter((s) => s.kind === 'shape')) {
    const k = key(s.image);
    if (!labels.has(k)) labels.set(k, new Map());
    const m = labels.get(k);
    m.set(s.label, (m.get(s.label) ?? 0) + 1);
  }
  const score = (samples) => {
    let right = 0;
    let clear = 0;
    for (const s of samples) {
      const a = answer(opacity, s.image);
      if (a.gap === 0 || a.label !== s.label) continue;
      right++;
      if (a.gap >= PASS.gap) clear++; // right, and easy to see
    }
    return { n: samples.length, accuracy: right / samples.length, clear: clear / samples.length };
  };
  const shapes = all.filter((s) => s.kind === 'shape' && s.test !== onTrain);
  const seen = new Map();
  for (const s of shapes) seen.set(key(s.image), labels.get(key(s.image)));
  const ceiling = [...seen.values()].reduce((sum, m) => sum + Math.max(...m.values()), 0) / shapes.length;
  const main = score(shapes);
  return {
    main,
    ceiling,
    byFlips: [1, 2, 3].map((f) => ({ flips: f, ...score(shapes.filter((s) => s.flips === f)) })),
    byClass: CLASSES.map((name, l) => ({ name, ...score(shapes.filter((s) => s.label === l)) })),
    variants: score(all.filter((s) => s.kind === 'variant' && s.flips === 0)),
    variantsTest: score(all.filter((s) => s.kind === 'variant' && s.flips === 1 && s.test)),
    clean: CLASSES.map((name) => ({ name, ...answer(opacity, SHAPES[name]) })),
    veils: opacity.flat().filter((a) => a > 0).length,
    maxOpacity: Math.max(...opacity.flat()),
    pass: main.accuracy >= PASS.accuracy && main.clear >= PASS.gapShare,
  };
}

export function formatReport(r) {
  const line = (label, s) => `${label.padEnd(34)} ${String(s.n).padStart(5)}  ${pct(s.accuracy).padStart(6)}  ${pct(s.clear).padStart(6)}`;
  return [
    `${'unseen images'.padEnd(34)} count   right   clear`,
    line('all, up to 3 wrong cells', r.main),
    ...r.byFlips.map((s) => line(`  ${s.flips} wrong`, s)),
    ...r.byClass.map((s) => line(`  ${s.name}`, s)),
    `best possible on this set: ${pct(r.ceiling)}`,
    line('other drawings (trained on)', r.variants),
    line('other drawings, 1 wrong cell', r.variantsTest),
    'perfect drawings: ' + r.clean.map((c) => `${c.name}->${CLASSES[c.label]} [${c.brightness}] gap ${c.gap}`).join('; '),
    `veils: ${r.veils}, darkest single veil: ${pct(r.maxOpacity)}`,
    `clear = right, and the winner is at least ${PASS.gap} of 255 darker than the runner-up`,
    r.pass ? 'PASS' : 'FAIL',
  ].join('\n');
}

export const loadOpacity = (path = new URL('../model/opacity.json', import.meta.url)) => {
  const { opacity } = JSON.parse(readFileSync(path, 'utf8'));
  return CLASSES.map((c) => opacity[c]);
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = evaluate(loadOpacity());
  console.log(formatReport(r));
  if (!r.pass) process.exitCode = 1;
}
