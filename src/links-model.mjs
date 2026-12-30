// The 3x3 model for the link version of the deck.
import { fit } from './fit.mjs';
import { answer } from './model.mjs';
import { CLASSES, flips, key } from './shapes.mjs';

const grid = (s) => [...s.replaceAll(' ', '')].map(Number);
// Minus sits in the middle row only: one layer cannot also learn the other rows.
export const DRAWINGS = {
  plus: [grid('010 111 010')],
  times: [grid('101 010 101')],
  minus: [grid('000 111 000')],
  box: [grid('111 101 111')],
};

export function samples3() {
  const perfect = new Set(Object.values(DRAWINGS).flat().map(key));
  return CLASSES.flatMap((name, label) =>
    DRAWINGS[name].flatMap((base) => [
      { image: base, label, flips: 0 },
      ...[...flips(base, 1)].filter((image) => !perfect.has(key(image))).map((image) => ({ image, label, flips: 1 })),
    ]),
  );
}

export function fit3() {
  const s = samples3();
  return fit(s, s.map((x) => (x.flips === 0 ? 20 : 1)), { classes: CLASSES.length, targetGap: 60 / 255 });
}

export function report3(opacity) {
  const s = samples3();
  const owners = new Map();
  for (const x of s) owners.set(key(x.image), (owners.get(key(x.image)) ?? new Set()).add(x.label));
  const ok = (x) => { const a = answer(opacity, x.image); return a.gap > 0 && a.label === x.label; };
  const one = s.filter((x) => x.flips === 1);
  const fair = one.filter((x) => owners.get(key(x.image)).size === 1);
  return {
    perfect: s.filter((x) => x.flips === 0).map((x) => ({ name: CLASSES[x.label], image: key(x.image), right: ok(x), ...answer(opacity, x.image) })),
    oneWrong: [one.filter(ok).length, one.length],
    oneWrongFair: [fair.filter(ok).length, fair.length],
  };
}
