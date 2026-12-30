// Trains the 5x5 model and writes model/opacity.json.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fit } from './fit.mjs';
import { CLASSES, dataset } from './shapes.mjs';
import { evaluate, formatReport } from './evaluate.mjs';

const TARGET_GAP = 50 / 255; // aim above the 20/255 pass mark, to leave room
// Higher helps small or shifted drawings and hurts messy ones. 10 was the balance
// found on training images: all six other drawings right, still above the pass mark.
const VARIANT_WEIGHT = 10;

const train = dataset().filter((s) => !s.test);
const weightOf = (s) => (s.kind === 'variant' ? VARIANT_WEIGHT : s.flips === 0 ? 50 : s.flips === 1 ? 5 : 1);
const opacity = fit(train, train.map(weightOf), { classes: CLASSES.length, targetGap: TARGET_GAP });
const result = evaluate(opacity);
console.log(formatReport(result));
mkdirSync('model', { recursive: true });
const rows = opacity.map((r, k) => `    ${JSON.stringify(CLASSES[k])}: ${JSON.stringify(r)}`).join(',\n');
writeFileSync('model/opacity.json', `{\n  "grid": [5, 5],\n  "opacity": {\n${rows}\n  }\n}\n`);
console.log('Wrote model/opacity.json');
if (!result.pass) process.exitCode = 1;
