// Fits the veil opacities by gradient descent. No dependencies, same result every run.
const STEPS = 1500;
const RATE = 0.02;
const MIN_OPACITY = 0.01; // thinner veils are dropped: nobody can see them

/** samples: [{ image, label }]. targetGap: how much brighter every wrong box should be, 0..1. */
export function fit(samples, sampleWeight, { classes, targetGap }) {
  const K = classes;
  const N = samples[0].image.length;
  const cells = samples.map((s) => s.image.flatMap((v, i) => (v ? [i] : [])));
  const total = sampleWeight.reduce((a, b) => a + b);
  const w = Array.from({ length: K }, () => new Float64Array(N).fill(0.1));
  const m = w.map(() => new Float64Array(N));
  const v = w.map(() => new Float64Array(N));

  for (let step = 1; step <= STEPS; step++) {
    const grad = w.map(() => new Float64Array(N));
    samples.forEach(({ label }, n) => {
      const on = cells[n];
      const b = w.map((row) => Math.exp(-on.reduce((sum, i) => sum + row[i], 0)));
      // Squared hinge: every other box should be targetGap brighter than the right one.
      for (let k = 0; k < K; k++) {
        if (k === label) continue;
        const short = targetGap - (b[k] - b[label]);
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

  return w.map((row) =>
    [...row].map((x) => {
      const a = Math.round((1 - Math.exp(-x)) * 1000) / 1000; // PowerPoint shows 0.1% steps
      return a < MIN_OPACITY ? 0 : a;
    }),
  );
}
