// Trains and builds everything again and checks that the saved files are the same.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const FILES = ['model/opacity.json', 'dist/pptx-perceptron-links.pptx', 'dist/pptx-perceptron.pptx'];
const before = FILES.map((f) => readFileSync(f));
for (const script of ['src/train.mjs', 'src/build.mjs', 'src/build-links.mjs']) {
  const { status } = spawnSync(process.execPath, [script], { stdio: 'inherit' });
  if (status !== 0) process.exit(1);
}
const changed = FILES.filter((f, i) => !readFileSync(f).equals(before[i]));
if (changed.length) {
  console.error(`Not the same after a rebuild: ${changed.join(', ')}`);
  process.exit(1);
}
console.log('Same files after a rebuild.');
