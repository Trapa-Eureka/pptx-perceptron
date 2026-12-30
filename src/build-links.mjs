// The main deck, for Google Slides. No animations, only links between slides, so it does not
// depend on click triggers. Works in Google Slides. Keynote ignores these links.
//
// Slide 1 is the start page and the last slide shows the numbers inside. Between
// them are the 512 possible drawings on 3x3 cells, one slide each. A cell links
// to the slide where that cell is flipped. The answer is still not stored
// anywhere: every slide stacks the veils of its pressed cells, and the app that
// draws the slide does the sum.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';
import PptxGenJS from 'pptxgenjs';
import { fixedZip } from './animate.mjs';
import { DRAWINGS, fit3 } from './links-model.mjs';
import { CLASSES } from './shapes.mjs';

const OUT = 'dist/pptx-perceptron-links.pptx';
const CELLS = 9;
const DRAWN = 2 ** CELLS;
const START = 1;
const INSIDE = DRAWN + 2;
const SLIDES = DRAWN + 2;
/** Bit i of mask says if cell i is pressed. */
export const slideOf = (mask) => mask + 2;
const LABEL = { plus: '+  plus', times: '×  times', minus: '−  minus', box: '□  box' };
const emu = (inch) => Math.round(inch * 914400);
const fillXml = (color, opacity = 1) =>
  color
    ? `<a:solidFill><a:srgbClr val="${color}">${opacity < 1 ? `<a:alpha val="${Math.round(opacity * 100000)}"/>` : ''}</a:srgbClr></a:solidFill>`
    : '<a:noFill/>';

const INK = '1F2933';
const BLUE = '2F6FDE';
const LINE = '9AA5B1';
const BUTTON = 'E4E7EB';
const NS =
  'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';

function page(self) {
  const links = []; // slide numbers, in rId order after the layout
  const link = (target) => {
    if (!links.includes(target)) links.push(target);
    return `rId${links.indexOf(target) + 2}`;
  };
  let id = 1;
  const shapes = [];
  // Every shape has a link, to its own slide if it is not a button. Some apps go
  // to the next slide on any click that is not on a link.
  const add = (name, x, y, w, h, { color, opacity: a, line, text, size = 18, bold, ink = INK, align = 'ctr', anchor = 'ctr', to = self } = {}) =>
    shapes.push(
      `<p:sp><p:nvSpPr><p:cNvPr id="${++id}" name="${name}"><a:hlinkClick r:id="${link(to)}" action="ppaction://hlinksldjump"/></p:cNvPr><p:cNvSpPr/><p:nvPr/></p:nvSpPr>` +
        `<p:spPr><a:xfrm><a:off x="${emu(x)}" y="${emu(y)}"/><a:ext cx="${emu(w)}" cy="${emu(h)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>${fillXml(color, a)}` +
        `<a:ln${line ? ' w="12700"' : ''}>${fillXml(line)}</a:ln></p:spPr>` +
        `<p:txBody><a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" anchor="${anchor}"/><a:lstStyle/><a:p><a:pPr algn="${align}"/>` +
        (text ? `<a:r><a:rPr lang="en-US" sz="${size * 100}"${bold ? ' b="1"' : ''}>${fillXml(ink)}<a:latin typeface="Arial"/><a:cs typeface="Arial"/></a:rPr><a:t>${text}</a:t></a:r>` : `<a:endParaRPr lang="en-US" sz="${size * 100}"/>`) +
        `</a:p></p:txBody></p:sp>`,
    );
  const label = (name, text, x, y, w, h, o = {}) => add(name, x, y, w, h, { text, align: 'l', anchor: 't', ...o });
  const button = (name, text, x, y, w, to, o = {}) => add(name, x, y, w, 0.5, { color: BUTTON, line: LINE, text, to, ...o });
  add('backdrop', 0, 0, 13.3333, 7.5, { color: 'FFFFFF' });
  const done = () => ({
    links,
    xml:
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<p:sld ${NS}><p:cSld><p:bg><p:bgPr>${fillXml('FFFFFF')}<a:effectLst/></p:bgPr></p:bg><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>` +
      `<p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>${shapes.join('')}</p:spTree></p:cSld>` +
      `<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr><p:transition advClick="0"/></p:sld>`,
  });
  return { add, label, button, done };
}

function startPage() {
  const { add, label, button, done } = page(START);
  label('title', 'This slide deck is a tiny AI', 0.7, 0.6, 12, 0.7, { size: 40, bold: true });
  label('about', 'It can tell four shapes apart. No macros, no code, no AI server. Only slides.', 0.7, 1.4, 12, 0.4, { size: 20 });
  label('shapes', 'Draw one of these', 0.7, 2.3, 12, 0.4, { size: 20, bold: true });
  CLASSES.forEach((name, k) => {
    const x = 0.7 + k * 3.1;
    DRAWINGS[name][0].forEach((v, i) =>
      add(`example-${name}-${i + 1}`, x + (i % 3) * 0.72, 2.8 + Math.floor(i / 3) * 0.72, 0.68, 0.68, { color: v ? BLUE : 'FFFFFF', line: LINE }));
    label(`example-${name}`, LABEL[name], x, 5.0, 2.12, 0.35, { align: 'ctr' });
  });
  label('note-minus', 'Draw − in the middle row.', 0.7, 5.5, 12, 0.35);
  button('start', 'Start drawing', 0.7, 6.2, 2.8, slideOf(0), { color: BLUE, line: BLUE, ink: 'FFFFFF', bold: true });
  label('note-mouse', 'Start the slideshow first. Then use the mouse, not the arrow keys.', 3.8, 6.2, 8.8, 0.5, { anchor: 'ctr' });
  return done();
}

export function drawingPage(mask, opacity) {
  const { add, label, button, done } = page(slideOf(mask));
  label('title', 'Draw a shape. The darkest box is the answer.', 0.7, 0.35, 12, 0.6, { size: 32, bold: true });
  label('help', 'Click a square to paint it. Click it again to erase it. Draw − in the middle row.', 0.7, 0.98, 12, 0.35);
  label('heading-draw', 'Draw here', 0.7, 1.5, 4.54, 0.32, { bold: true });
  label('heading-answer', 'AI’s answer', 6.6, 1.5, 5.9, 0.32, { bold: true });
  for (let i = 0; i < CELLS; i++)
    add(`cell-${i + 1}`, 0.7 + (i % 3) * 1.54, 1.9 + Math.floor(i / 3) * 1.54, 1.46, 1.46, {
      color: mask & (1 << i) ? BLUE : 'FFFFFF', line: LINE, to: slideOf(mask ^ (1 << i)),
    });
  button('clear', 'Clear', 0.7, 6.6, 4.54, slideOf(0));
  button('examples', 'See the shapes', 6.6, 6.6, 2.8, START);
  button('inside', 'Look inside the AI', 9.7, 6.6, 2.8, INSIDE);
  CLASSES.forEach((name, k) => {
    const [x, y, w, h] = [6.6 + (k % 2) * 3.1, 1.9 + Math.floor(k / 2) * 2.3, 2.8, 1.7];
    add(`answer-${name}`, x, y, w, h, { color: 'FFFFFF', line: LINE });
    for (let i = 0; i < CELLS; i++)
      if (mask & (1 << i) && opacity[k][i] > 0) add(`veil-${name}-${i + 1}`, x, y, w, h, { color: '000000', opacity: opacity[k][i] });
    label(`label-${name}`, LABEL[name], x, y + h + 0.1, w, 0.35, { align: 'ctr' });
  });
  return done();
}

function insidePage(opacity) {
  const { add, label, button, done } = page(INSIDE);
  label('title', `Inside the AI: ${CLASSES.length * CELLS} numbers`, 0.7, 0.6, 12, 0.7, { size: 40, bold: true });
  label('how-1', 'Click a square, and each answer box gets one see-through black layer.', 0.7, 1.45, 12, 0.4, { size: 20 });
  label('how-2', 'These numbers say how dark that layer is. The AI learned them from examples.', 0.7, 1.87, 12, 0.4, { size: 20 });
  CLASSES.forEach((name, k) => {
    const x = 0.7 + k * 3.1;
    for (let i = 0; i < CELLS; i++) {
      const a = opacity[k][i];
      const at = [x + (i % 3) * 0.88, 2.7 + Math.floor(i / 3) * 0.88, 0.84, 0.84];
      add(`weight-back-${name}-${i + 1}`, ...at, { color: 'FFFFFF', line: LINE });
      add(`weight-${name}-${i + 1}`, ...at, { ...(a > 0 ? { color: '000000', opacity: a } : {}) });
      label(`weight-text-${name}-${i + 1}`, `${Math.round(a * 100)}%`, ...at, { align: 'ctr', anchor: 'ctr', size: 16, ink: a > 0 ? '000000' : '7B8794' });
    }
    label(`weight-label-${name}`, LABEL[name], x, 5.42, 2.6, 0.35, { align: 'ctr' });
  });
  button('back', 'Back to drawing', 0.7, 6.2, 2.8, slideOf(0), { color: BLUE, line: BLUE, ink: 'FFFFFF', bold: true });
  label('stack', 'The layers stack up. Adding them is all the thinking this AI does.', 3.8, 6.2, 8.8, 0.5, { anchor: 'ctr' });
  return done();
}

export async function buildLinkDeck(opacity) {
  const pres = new PptxGenJS();
  pres.layout = 'LAYOUT_WIDE';
  pres.title = pres.author = pres.company = 'pptx-perceptron';
  for (let i = 0; i < SLIDES; i++) pres.addSlide();
  const zip = await JSZip.loadAsync(await pres.write({ outputType: 'nodebuffer' }));

  const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  for (let n = 1; n <= SLIDES; n++) {
    const { xml, links } = n === START ? startPage() : n === INSIDE ? insidePage(opacity) : drawingPage(n - 2, opacity);
    const rels = `ppt/slides/_rels/slide${n}.xml.rels`;
    const layout = (await zip.file(rels).async('string')).match(/Target="(\.\.\/slideLayouts\/[^"]+)"/)[1];
    zip.file(`ppt/slides/slide${n}.xml`, xml);
    zip.file(
      rels,
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/slideLayout" Target="${layout}"/>` +
        links.map((t, i) => `<Relationship Id="rId${i + 2}" Type="${rel}/slide" Target="slide${t}.xml"/>`).join('') +
        '</Relationships>',
    );
  }
  // pptxgenjs adds an empty notes page to every slide. Not needed.
  for (const name of Object.keys(zip.files)) if (name.startsWith('ppt/notesSlides/')) delete zip.files[name];
  const types = await zip.file('[Content_Types].xml').async('string');
  zip.file('[Content_Types].xml', types.replace(/<Override PartName="\/ppt\/notesSlides\/[^>]*>/g, ''));
  return fixedZip(zip);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync('dist', { recursive: true });
  const file = await buildLinkDeck(fit3());
  writeFileSync(OUT, file);
  console.log(`Wrote ${OUT} (${Math.round(file.length / 1024)} KB, ${SLIDES} slides)`);
}
