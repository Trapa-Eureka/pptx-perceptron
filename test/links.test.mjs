// Walks the finished link deck by its links, the way a person clicks.
import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import JSZip from 'jszip';
import { buildLinkDeck } from '../src/build-links.mjs';
import { DRAWINGS, fit3, report3 } from '../src/links-model.mjs';
import { answer, brightness } from '../src/model.mjs';
import { CLASSES } from '../src/shapes.mjs';

const opacity = fit3();
const slides = [];
const FIRST = 2; // the empty grid
const LAST = 513;

before(async () => {
  const zip = await JSZip.loadAsync(await buildLinkDeck(opacity));
  assert.deepEqual(Object.keys(zip.files).filter((n) => /vba|notesSlide\d/i.test(n)), []);
  for (let n = 1; n <= 514; n++) {
    const xml = await zip.file(`ppt/slides/slide${n}.xml`).async('string');
    const rels = await zip.file(`ppt/slides/_rels/slide${n}.xml.rels`).async('string');
    assert.doesNotMatch(rels, /External/);
    const target = new Map([...rels.matchAll(/Id="(rId\d+)"[^>]*Target="slide(\d+)\.xml"/g)].map((m) => [m[1], Number(m[2])]));
    const shapes = [...xml.matchAll(/<p:sp>.*?<\/p:sp>/gs)].map(([sp]) => ({
      name: sp.match(/name="([^"]*)"/)[1],
      to: target.get(sp.match(/<a:hlinkClick r:id="(rId\d+)"/)?.[1]),
      color: sp.match(/<p:spPr>.*?srgbClr val="(\w+)"/s)?.[1],
      alpha: Number(sp.match(/<a:alpha val="(\d+)"/)?.[1] ?? 0) / 100000,
    }));
    slides[n] = { shapes, get: (name) => shapes.find((s) => s.name === name) };
  }
});

const boxes = (n) =>
  CLASSES.map((c) => slides[n].shapes.filter((s) => s.name.startsWith(`veil-${c}-`)).reduce((b, s) => Math.round(b * (1 - s.alpha)), 255));

test('all 512 drawings show the numbers of the model', () => {
  for (let n = FIRST; n <= LAST; n++) {
    const image = [...Array(9)].map((_, i) => (slides[n].get(`cell-${i + 1}`).color === '2F6FDE' ? 1 : 0));
    assert.deepEqual(boxes(n), brightness(opacity, image));
  }
});

test('a click changes only that cell, and a second click undoes it', () => {
  const pressed = (n) => slides[n].shapes.filter((s) => s.name.startsWith('cell-')).map((s) => s.color === '2F6FDE');
  for (let n = FIRST; n <= LAST; n++)
    for (let i = 0; i < 9; i++) {
      const next = slides[n].get(`cell-${i + 1}`).to;
      assert.deepEqual(pressed(next), pressed(n).map((v, j) => (j === i ? !v : v)));
      assert.equal(slides[next].get(`cell-${i + 1}`).to, n);
    }
});

test('the buttons go to the right slide, and every other shape stays put', () => {
  const buttons = { clear: FIRST, examples: 1, inside: 514 };
  for (let n = FIRST; n <= LAST; n++)
    for (const s of slides[n].shapes) if (!s.name.startsWith('cell-')) assert.equal(s.to, buttons[s.name] ?? n);
  assert.deepEqual(boxes(FIRST), [255, 255, 255, 255]);
});

test('the start page and the inside page lead to the empty grid', () => {
  for (const [n, button] of [[1, 'start'], [514, 'back']])
    for (const s of slides[n].shapes) assert.equal(s.to, s.name === button ? FIRST : n);
});

test('the inside page shows the numbers of the model', () => {
  CLASSES.forEach((name, k) => opacity[k].forEach((a, i) => assert.equal(slides[514].get(`weight-${name}-${i + 1}`).alpha, a)));
});

test('all four shapes are right and easy to see', () => {
  CLASSES.forEach((name, label) => {
    for (const d of DRAWINGS[name]) {
      const a = answer(opacity, d);
      assert.ok(a.label === label && a.gap >= 40, `${name} ${a.brightness}`);
    }
  });
  const { oneWrongFair } = report3(opacity);
  assert.equal(oneWrongFair[0], oneWrongFair[1]);
});
