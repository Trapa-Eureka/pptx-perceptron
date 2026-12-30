// Reads the finished .pptx back and plays it: clicks shapes, runs the triggers
// found in the XML, stacks the veils it can see, and compares with the model.
// Nothing here is shared with the code that wrote the file.
import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import JSZip from 'jszip';
import { buildDeck } from '../src/build.mjs';
import { loadOpacity } from '../src/evaluate.mjs';
import { brightness } from '../src/model.mjs';
import { CLASSES, dataset, SHAPES } from '../src/shapes.mjs';

const opacity = loadOpacity();
let file;
let zip;
let xml;
let shapes;
let sequences;

before(async () => {
  file = await buildDeck(opacity);
  zip = await JSZip.loadAsync(file);
  xml = await zip.file('ppt/slides/slide1.xml').async('string');
  shapes = [...xml.matchAll(/<p:sp>.*?<\/p:sp>/gs)].map(([sp]) => {
    const [, id, name] = sp.match(/<p:cNvPr id="(\d+)" name="([^"]*)"/);
    const [, x, y] = sp.match(/<a:off x="(-?\d+)" y="(-?\d+)"/).map(Number);
    const [, w, h] = sp.match(/<a:ext cx="(\d+)" cy="(\d+)"/).map(Number);
    const alpha = sp.match(/<a:alpha val="(\d+)"/);
    return { id, name, x, y, w, h, opacity: alpha ? Number(alpha[1]) / 100000 : null };
  });
  sequences = [...xml.matchAll(/<p:seq .*?<\/p:seq>/gs)].map(([seq]) => ({
    on: seq.match(/<p:stCondLst><p:cond evt="onClick"[^>]*><p:tgtEl><p:spTgt spid="(\d+)"/)[1],
    set: [...seq.matchAll(/<p:set>.*?spid="(\d+)".*?<p:strVal val="(\w+)"/gs)].map((m) => [m[1], m[2] === 'visible']),
  }));
});

function play() {
  const visible = new Map(shapes.map((s) => [s.id, true]));
  const first = new Set();
  for (const { set } of sequences)
    for (const [id, show] of set) if (!first.has(id)) { first.add(id); visible.set(id, !show); }
  const named = (n) => shapes.find((s) => s.name === n);
  return {
    // The topmost visible shape at that point takes the click.
    click(name) {
      const t = named(name);
      const [px, py] = [t.x + t.w / 2, t.y + t.h / 2];
      const hit = shapes.findLast((s) => visible.get(s.id) && px >= s.x && px <= s.x + s.w && py >= s.y && py <= s.y + s.h);
      for (const q of sequences.filter((q) => q.on === hit.id)) for (const [id, show] of q.set) visible.set(id, show);
    },
    boxes: () =>
      CLASSES.map((c) => {
        const b = named(`answer-${c}`);
        return shapes
          .filter((s) => s.opacity !== null && visible.get(s.id) && s.x === b.x && s.y === b.y && s.w === b.w && s.h === b.h)
          .reduce((light, s) => Math.round(light * (1 - s.opacity)), 255);
      }),
  };
}
const cell = (i) => `cell-r${Math.floor(i / 5) + 1}c${(i % 5) + 1}-off`;
const WHITE = [255, 255, 255, 255];

test('the slide starts white and gives the same numbers as the model', () => {
  const images = [...Object.values(SHAPES), ...dataset().filter((s) => s.test).slice(0, 400).map((s) => s.image)];
  for (const image of images) {
    const p = play();
    assert.deepEqual(p.boxes(), WHITE);
    image.forEach((v, i) => v && p.click(cell(i)));
    assert.deepEqual(p.boxes(), brightness(opacity, image));
  }
});

test('clicking a cell again erases it, in any order', () => {
  const p = play();
  for (let i = 0; i < 25; i++) p.click(cell(i));
  for (let i = 24; i >= 0; i--) if (!SHAPES.times[i]) p.click(cell(i));
  assert.deepEqual(p.boxes(), brightness(opacity, SHAPES.times));
});

test('Clear empties the grid, and the cells still work after it', () => {
  const p = play();
  for (let i = 0; i < 25; i += 2) p.click(cell(i));
  p.click('clear');
  assert.deepEqual(p.boxes(), WHITE);
  SHAPES.plus.forEach((v, i) => v && p.click(cell(i)));
  assert.deepEqual(p.boxes(), brightness(opacity, SHAPES.plus));
});

test('no macros, no scripts, no outside links', async () => {
  const names = Object.keys(zip.files);
  assert.deepEqual(names.filter((n) => /vba|activeX|embeddings|\.bin$/i.test(n) || n.endsWith('/')), []);
  assert.doesNotMatch(await zip.file('[Content_Types].xml').async('string'), /macroEnabled/);
  for (const n of names.filter((n) => n.endsWith('.rels'))) assert.doesNotMatch(await zip.file(n).async('string'), /TargetMode="External"/);
});

test('shape ids are unique and a click on empty space does nothing', () => {
  const ids = [...xml.matchAll(/<p:cNvPr id="(\d+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  assert.match(xml, /<p:transition advClick="0"\/>/);
});

test('the build is the same every time', async () => {
  await new Promise((r) => setTimeout(r, 1100));
  assert.ok(file.equals(await buildDeck(opacity)));
});
