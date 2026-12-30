// Turns model/opacity.json into dist/pptx-perceptron.pptx.
// For desktop PowerPoint only: Keynote and Google Slides ignore click triggers.
// No macros.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import PptxGenJS from 'pptxgenjs';
import { addAnimations, cellTriggers } from './animate.mjs';
import { loadOpacity } from './evaluate.mjs';
import { CLASSES } from './shapes.mjs';

const OUT = 'dist/pptx-perceptron.pptx';
const INK = '1F2933';
const FONT = 'Arial';
const LABEL = { plus: '+  plus', times: '×  times', minus: '−  minus', box: '□  box' };

export async function buildDeck(opacity) {
  const pres = new PptxGenJS();
  pres.layout = 'LAYOUT_WIDE'; // 13.33 x 7.5 in
  pres.title = 'pptx-perceptron';
  pres.author = 'pptx-perceptron';
  pres.company = 'pptx-perceptron';
  const slide = pres.addSlide();
  slide.background = { color: 'FFFFFF' };

  const text = (name, value, x, y, w, h, o = {}) =>
    slide.addText(value, { objectName: name, isTextBox: true, x, y, w, h, margin: 0, fontFace: FONT, fontSize: 18, color: INK, valign: 'top', ...o });
  const rect = (name, x, y, w, h, fill, o = {}) =>
    slide.addText(o.label ?? '', {
      shape: pres.ShapeType.rect, objectName: name, x, y, w, h, fill,
      align: 'center', valign: 'middle', fontFace: FONT, fontSize: 18, color: INK,
      ...(o.line === null ? {} : { line: { color: '9AA5B1', width: 1 } }),
    });

  text('title', 'Draw a shape. The darkest box is the answer.', 0.7, 0.35, 12, 0.6, { fontSize: 32, bold: true });
  text('help', 'Click the squares on the left to draw +, ×, − or □. Click a square again to erase it.', 0.7, 0.98, 12, 0.35);
  text('heading-draw', 'Draw here', 0.7, 1.5, 4.54, 0.32, { bold: true });
  text('heading-answer', 'AI’s answer', 6.6, 1.5, 5.9, 0.32, { bold: true });

  // Input: 25 cells. The blue tile sits on the white one and starts hidden.
  const SIZE = 0.86;
  const STEP = 0.92;
  const cell = (i) => `cell-r${Math.floor(i / 5) + 1}c${(i % 5) + 1}`;
  const each = [...Array(25).keys()];
  for (const [suffix, color] of [['off', 'FFFFFF'], ['on', '2F6FDE']])
    for (const i of each)
      rect(`${cell(i)}-${suffix}`, 0.7 + (i % 5) * STEP, 1.9 + Math.floor(i / 5) * STEP, SIZE, SIZE, { color });
  rect('clear', 0.7, 6.6, 4 * STEP + SIZE, 0.5, { color: 'E4E7EB' }, { label: 'Clear' });

  // Output: 4 white boxes, each under its own stack of veils.
  const box = (k) => ({ x: 6.6 + (k % 2) * 3.1, y: 1.9 + Math.floor(k / 2) * 2.45, w: 2.8, h: 1.8 });
  CLASSES.forEach((name, k) => {
    const { x, y, w, h } = box(k);
    rect(`answer-${name}`, x, y, w, h, { color: 'FFFFFF' });
    text(`label-${name}`, LABEL[name], x, y + h + 0.1, w, 0.35, { align: 'center' });
  });
  const veils = each.map(() => []);
  CLASSES.forEach((name, k) => {
    const { x, y, w, h } = box(k);
    for (const i of each) {
      const a = opacity[k][i];
      if (a === 0) continue;
      const veil = `veil-${name}-${cell(i).slice(5)}`;
      rect(veil, x, y, w, h, { color: '000000', transparency: Math.round((1 - a) * 1000) / 10 }, { line: null });
      veils[i].push(veil);
    }
  });

  const triggers = cellTriggers(each.map((i) => [cell(i), veils[i]]), 'clear');
  return addAnimations(await pres.write({ outputType: 'nodebuffer' }), [triggers]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync('dist', { recursive: true });
  const file = await buildDeck(loadOpacity());
  writeFileSync(OUT, file);
  console.log(`Wrote ${OUT} (${Math.round(file.length / 1024)} KB)`);
}
