import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answer, brightness } from '../src/model.mjs';
import { evaluate, loadOpacity } from '../src/evaluate.mjs';
import { CLASSES, dataset, key, SHAPES, VARIANTS } from '../src/shapes.mjs';

const opacity = loadOpacity();

test('the saved model passes the step 2 bar', () => {
  const r = evaluate(opacity);
  assert.ok(r.main.accuracy >= 0.95, `accuracy ${r.main.accuracy}`);
  assert.ok(r.main.clear >= 0.9, `clear ${r.main.clear}`);
});

test('perfect drawings are right and easy to see', () => {
  CLASSES.forEach((name, label) => {
    const a = answer(opacity, SHAPES[name]);
    assert.equal(a.label, label);
    assert.ok(a.gap >= 40, `${name} gap ${a.gap}`);
  });
});

test('small and shifted drawings are right', () => {
  CLASSES.forEach((name, label) => {
    for (const v of VARIANTS[name]) {
      const a = answer(opacity, v);
      assert.ok(a.label === label && a.gap > 0, `${name} ${key(v)} ${a.brightness}`);
    }
  });
});

test('an empty grid leaves every box white', () => {
  assert.deepEqual(brightness(opacity, Array(25).fill(0)), [255, 255, 255, 255]);
});

test('opacities can be written to a slide: 0..1 in steps of 0.1%', () => {
  assert.equal(opacity.length, 4);
  for (const row of opacity) {
    assert.equal(row.length, 25);
    for (const a of row) {
      assert.ok(a >= 0 && a < 1);
      assert.ok(Math.abs(a * 1000 - Math.round(a * 1000)) < 1e-9);
    }
  }
});

test('no picture is in both the training and the test set', () => {
  const side = new Map();
  for (const s of dataset()) {
    const k = key(s.image);
    assert.equal(side.get(k) ?? s.test, s.test);
    side.set(k, s.test);
  }
});
