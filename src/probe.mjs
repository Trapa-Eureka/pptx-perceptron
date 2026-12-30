// Step 1 probe: does PowerPoint do what the network needs?
// Writes probe/step1-probe.pptx. No model here, only two hand-picked tests.
import { mkdirSync, writeFileSync } from 'node:fs';
import JSZip from 'jszip';
import PptxGenJS from 'pptxgenjs';
import { timingXml } from './timing.mjs';

const OUT = 'probe/step1-probe.pptx';
const gray = (opacities) => Math.round(255 * opacities.reduce((light, a) => light * (1 - a), 1));
const hex = (g) => g.toString(16).padStart(2, '0').repeat(3).toUpperCase();

const pres = new PptxGenJS();
pres.layout = 'LAYOUT_WIDE';
pres.title = 'pptx-perceptron step 1 probe';
const triggersBySlide = [];

function newSlide(title, help) {
  const slide = pres.addSlide();
  slide.background = { color: 'FFFFFF' };
  const text = (value, x, y, w, h, o = {}) =>
    slide.addText(value, { x, y, w, h, isTextBox: true, margin: 0, fontFace: 'Arial', color: '222222', fontSize: 16, valign: 'top', ...o });
  text(title, 0.6, 0.4, 12, 0.6, { fontSize: 28, bold: true });
  text(help, 0.6, 1.1, 12, 0.9);
  const shape = (name, x, y, w, h, fill, label, line = { color: '888888', width: 1 }, link, color = '222222') => {
    const o = { shape: pres.ShapeType.rect, objectName: name, x, y, w, h, fill, align: 'center', valign: 'middle', fontFace: 'Arial', fontSize: 20, color };
    if (line) o.line = line;
    if (link) o.hyperlink = link;
    slide.addText(label ?? '', o);
    return name;
  };
  // A cell is a white tile with a blue tile on top. White shows the blue tile
  // and the veils; blue hides them again. No click counting, so "clear all"
  // can never get out of step with the cells.
  const cell = (name, label, x, y, size) => {
    shape(`${name}-off`, x, y, size, size, { color: 'FFFFFF' }, label);
    shape(`${name}-on`, x, y, size, size, { color: '2F6FDE' }, label, undefined, undefined, 'FFFFFF');
  };
  const veil = (name, x, y, w, h, opacity) =>
    shape(name, x, y, w, h, { color: '000000', transparency: Math.round((1 - opacity) * 1000) / 10 }, '', null);
  const triggers = [];
  triggersBySlide.push(triggers);
  return { slide, text, shape, cell, veil, triggers };
}

function wire(s, cells, clearName) {
  for (const [c, veils] of cells) s.triggers.push({ on: `${c}-off`, show: [`${c}-on`, ...veils] });
  for (const [c, veils] of cells) s.triggers.push({ on: `${c}-on`, hide: [`${c}-on`, ...veils] });
  s.triggers.push({ on: clearName, hide: cells.flatMap(([c, veils]) => [`${c}-on`, ...veils]) });
}

// Test A: 2 cells x 2 answer boxes.
{
  const s = newSlide('시험 A. 누르기, 지우기, 전체 지우기', '칸 1과 칸 2를 눌러 보세요. 아래 표대로 상자 A와 B가 어두워지면 정상입니다. 빈 곳을 눌러도 슬라이드가 넘어가면 안 됩니다.');
  const W = { 1: { A: 0.5, B: 0.1 }, 2: { A: 0.1, B: 0.4 } };
  s.cell('cell1', '1', 0.9, 2.4, 1.4);
  s.cell('cell2', '2', 2.5, 2.4, 1.4);
  const X = { A: 5.4, B: 8.0 };
  for (const b of ['A', 'B']) {
    s.shape(`box${b}`, X[b], 2.4, 2, 1.4, { color: 'FFFFFF' });
    s.text(`상자 ${b}`, X[b], 3.9, 2, 0.4, { align: 'center' });
  }
  for (const c of [1, 2]) for (const b of ['A', 'B']) s.veil(`veil${c}${b}`, X[b], 2.4, 2, 1.4, W[c][b]);
  s.shape('clear', 0.9, 4.1, 3, 0.6, { color: 'EEEEEE' }, '전체 지우기');
  const g = (b, ...cs) => String(gray(cs.map((c) => W[c][b])));
  const rows = [
    ['누른 칸', 'A 밝기', 'B 밝기', '더 까만 상자'],
    ['없음', '255', '255', '같음'],
    ['1', g('A', 1), g('B', 1), 'A'],
    ['2', g('A', 2), g('B', 2), 'B'],
    ['1과 2', g('A', 1, 2), g('B', 1, 2), 'A'],
  ];
  s.slide.addTable(rows, { x: 0.9, y: 5.0, w: 9.1, colW: [2.2, 2.3, 2.3, 2.3], rowH: 0.36, fontFace: 'Arial', fontSize: 14, color: '222222', border: { type: 'solid', color: 'BBBBBB', pt: 1 } });
  s.shape('next', 10.7, 6.3, 2, 0.6, { color: 'EEEEEE' }, '시험 B로', undefined, { slide: 2 });
  wire(s, [['cell1', ['veil1A', 'veil1B']], ['cell2', ['veil2A', 'veil2B']]], 'clear');
}

// Test B: stacked veils against a plain gray made with the calculated value.
{
  const s = newSlide('시험 B. 겹친 막의 밝기', '왼쪽 절반은 막을 겹친 것이고, 오른쪽 절반은 계산한 색을 그냥 칠한 것입니다. 칸을 모두 누른 뒤 두 절반의 색이 같아 보이면 정상입니다. 가운데 가는 선은 괜찮습니다.');
  const five = [0.08, 0.15, 0.05, 0.2, 0.12];
  const many = Array.from({ length: 25 }, (_, i) => 0.01 + 0.002 * i);
  const row = (y, label, opacities) => {
    s.shape(`${label}-box`, 7, y, 2, 1.4, { color: 'FFFFFF' }, '', null);
    s.shape(`${label}-expected`, 9, y, 2, 1.4, { color: hex(gray(opacities)) }, '', null);
    s.text(`계산한 밝기 ${gray(opacities)}`, 7, y + 1.5, 4, 0.4, { align: 'center' });
    return opacities.map((a, i) => s.veil(`${label}-veil${i + 1}`, 7, y, 2, 1.4, a));
  };
  const v5 = row(2.2, 'five', five);
  five.forEach((_, i) => s.cell(`five${i + 1}`, String(i + 1), 0.9 + i * 1.1, 2.4, 1));
  s.text('다섯 칸을 하나씩 모두 누르기', 0.9, 3.6, 5.4, 0.4);
  const v25 = row(4.5, 'many', many);
  s.cell('many1', '25장', 0.9, 4.7, 1);
  s.text('한 번에 막 25장이 겹칩니다', 2.1, 5.0, 4.2, 0.4);
  s.shape('clear', 0.9, 6.3, 3, 0.6, { color: 'EEEEEE' }, '전체 지우기');
  s.shape('back', 10.7, 6.7, 2, 0.6, { color: 'EEEEEE' }, '시험 A로', undefined, { slide: 1 });
  wire(s, [...v5.map((v, i) => [`five${i + 1}`, [v]]), ['many1', v25]], 'clear');
}

// pptxgenjs cannot write animations, so add them to the slide XML afterwards.
const zip = await JSZip.loadAsync(await pres.write({ outputType: 'nodebuffer' }));
for (const [i, triggers] of triggersBySlide.entries()) {
  const path = `ppt/slides/slide${i + 1}.xml`;
  let xml = await zip.file(path).async('string');
  // pptxgenjs gives tables an id that a text box already has. Ids must be unique.
  xml = xml.replace(/<p:cNvPr id="\d+" name="Table (\d+)"/g, (_, n) => `<p:cNvPr id="${9000 + Number(n)}" name="Table ${n}"`);
  const ids = new Map([...xml.matchAll(/<p:cNvPr id="(\d+)" name="([^"]*)"/g)].map((m) => [m[2], m[1]]));
  const id = (name) => {
    if (!ids.has(name)) throw new Error(`No shape named ${name} on slide ${i + 1}`);
    return ids.get(name);
  };
  const resolved = triggers.map((t) => ({ on: id(t.on), show: t.show?.map(id), hide: t.hide?.map(id) }));
  // advClick="0": a click on empty space must not leave the slide.
  xml = xml.replace('</p:sld>', `<p:transition advClick="0"/>${timingXml(resolved)}</p:sld>`);
  zip.file(path, xml);
}
// Folder entries are not needed, and some cloud services reject them.
for (const [name, entry] of Object.entries(zip.files)) if (entry.dir) delete zip.files[name];
mkdirSync('probe', { recursive: true });
writeFileSync(OUT, await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
console.log(`Wrote ${OUT}`);
