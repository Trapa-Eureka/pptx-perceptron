// The four shapes, on a 5x5 grid read row by row. '#' = pressed cell.
const grid = (...rows) => [...rows.join('')].map((c) => (c === '#' ? 1 : 0));

export const CLASSES = ['plus', 'times', 'minus', 'box'];
export const SYMBOLS = { plus: '＋', times: '×', minus: '－', box: '□' };

export const SHAPES = {
  plus: grid('..#..', '..#..', '#####', '..#..', '..#..'),
  times: grid('#...#', '.#.#.', '..#..', '.#.#.', '#...#'),
  minus: grid('.....', '.....', '#####', '.....', '.....'),
  box: grid('#####', '#...#', '#...#', '#...#', '#####'),
};

// Other ways a person may draw the same shape.
export const VARIANTS = {
  plus: [grid('.....', '..#..', '.###.', '..#..', '.....')],
  times: [grid('.....', '.#.#.', '..#..', '.#.#.', '.....')],
  minus: [
    grid('.....', '.....', '.###.', '.....', '.....'),
    grid('.....', '#####', '.....', '.....', '.....'),
    grid('.....', '.....', '.....', '#####', '.....'),
  ],
  box: [grid('.....', '.###.', '.#.#.', '.###.', '.....')],
};

// Every image that differs from `base` in exactly `n` cells.
export function* flips(base, n, from = 0) {
  if (n === 0) {
    yield base;
    return;
  }
  for (let i = from; i <= base.length - n; i++) {
    const next = base.slice();
    next[i] ^= 1;
    yield* flips(next, n - 1, i + 1);
  }
}

export const key = (image) => image.join('');

// Splits by image, not by sample, so a picture is never in both sets.
export function isTest(image) {
  let h = 2166136261;
  for (const c of `split:${key(image)}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) % 5 === 0;
}

export function dataset(maxFlips = 3) {
  const samples = [];
  CLASSES.forEach((name, label) => {
    for (let n = 0; n <= maxFlips; n++)
      for (const image of flips(SHAPES[name], n)) samples.push({ image, label, flips: n, kind: 'shape' });
    for (const v of VARIANTS[name])
      for (let n = 0; n <= 1; n++)
        for (const image of flips(v, n)) samples.push({ image, label, flips: n, kind: 'variant' });
  });
  return samples.map((s) => ({ ...s, test: isTest(s.image) }));
}
