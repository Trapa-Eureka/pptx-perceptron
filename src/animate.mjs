// pptxgenjs cannot write animations. This adds them to a finished deck, and
// makes the file identical on every build.
import JSZip from 'jszip';
import { timingXml } from './timing.mjs';

const DATE = '2026-01-01T00:00:00Z';

/** triggersBySlide[i] = [{ on, show, hide }] with shape names of slide i + 1. */
export async function addAnimations(pptx, triggersBySlide) {
  const zip = await JSZip.loadAsync(pptx);
  for (const [i, triggers] of triggersBySlide.entries()) {
    const path = `ppt/slides/slide${i + 1}.xml`;
    let xml = await zip.file(path).async('string');
    // pptxgenjs gives tables an id that a text box already has. Ids must be unique.
    xml = xml.replace(/<p:cNvPr id="\d+" name="Table (\d+)"/g, (_, n) => `<p:cNvPr id="${9000 + Number(n)}" name="Table ${n}"`);
    const ids = new Map();
    for (const [, id, name] of xml.matchAll(/<p:cNvPr id="(\d+)" name="([^"]*)"/g)) {
      if (ids.has(name)) throw new Error(`Two shapes named ${name} on slide ${i + 1}`);
      ids.set(name, id);
    }
    const id = (name) => {
      if (!ids.has(name)) throw new Error(`No shape named ${name} on slide ${i + 1}`);
      return ids.get(name);
    };
    const resolved = triggers.map((t) => ({ on: id(t.on), show: t.show?.map(id), hide: t.hide?.map(id) }));
    // advClick="0": a click on empty space must not leave the slide.
    xml = xml.replace('</p:sld>', `<p:transition advClick="0"/>${timingXml(resolved)}</p:sld>`);
    zip.file(path, xml);
  }
  return fixedZip(zip);
}

/** Same bytes on every build. */
export async function fixedZip(zip) {
  const core = await zip.file('docProps/core.xml').async('string');
  zip.file('docProps/core.xml', core.replace(/(<dcterms:(?:created|modified)[^>]*>)[^<]*/g, `$1${DATE}`));

  // Folder entries are not needed, and some cloud services reject them.
  const out = new JSZip();
  for (const [name, entry] of Object.entries(zip.files))
    if (!entry.dir) out.file(name, await entry.async('nodebuffer'), { date: new Date(DATE), createFolders: false });
  return out.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', platform: 'DOS' });
}

/** cells: [[name, veilNames]]. White tile `name-off` turns a cell on, blue tile `name-on` turns it off. */
export function cellTriggers(cells, clear) {
  const parts = cells.map(([name, veils]) => [`${name}-on`, ...veils]);
  return [
    ...cells.map(([name], i) => ({ on: `${name}-off`, show: parts[i] })),
    ...cells.map(([name], i) => ({ on: `${name}-on`, hide: parts[i] })),
    { on: clear, hide: parts.flat() },
  ];
}
