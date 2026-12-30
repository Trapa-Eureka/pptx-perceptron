// The network, as the slide computes it.
//
// Each pressed cell lays one black veil with opacity a on each answer box.
// A veil lets (1 - a) of the light through, so stacked veils MULTIPLY.
// In logs that is a SUM: -ln(brightness) = sum of -ln(1 - a). That sum is the
// neuron, -ln(1 - a) is its weight, and the darkest box is the answer.

/** Brightness 0..255 of each box, rounded to 8 bits after every veil like a screen. */
export function brightness(opacity, image) {
  return opacity.map((row) => {
    let b = 255;
    row.forEach((a, i) => {
      if (image[i] && a > 0) b = Math.round(b * (1 - a));
    });
    return b;
  });
}

/** Darkest box, and how much darker it is than the runner-up. gap 0 = tie, no answer. */
export function answer(opacity, image) {
  const b = brightness(opacity, image);
  const order = b.map((v, i) => [v, i]).sort((p, q) => p[0] - q[0]);
  return { label: order[0][1], gap: order[1][0] - order[0][0], brightness: b };
}
