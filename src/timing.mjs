// Builds the <p:timing> XML for click-triggered show/hide animations.
// A trigger is { on: spid, show: [spid], hide: [spid] }: clicking shape `on`
// makes the `show` shapes appear and the `hide` shapes disappear, all at once.
//
// PowerPoint hides a shape at slide start when its FIRST effect is an entrance,
// so list the triggers that show a shape before the ones that hide it.

export function timingXml(triggers) {
  let id = 0;
  const next = () => ++id;
  const groups = new Map(); // spid -> number of effects so far
  const cond = '<p:stCondLst><p:cond delay="0"/></p:stCondLst>';
  const click = (spid) =>
    `<p:cond evt="onClick" delay="0"><p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl></p:cond>`;

  const effect = (spid, visible, first) => {
    const grp = groups.get(spid) ?? 0;
    groups.set(spid, grp + 1);
    return (
      `<p:par><p:cTn id="${next()}" presetID="1" presetClass="${visible ? 'entr' : 'exit'}" presetSubtype="0" ` +
      `fill="hold" grpId="${grp}" nodeType="${first ? 'clickEffect' : 'withEffect'}">${cond}<p:childTnLst>` +
      `<p:set><p:cBhvr><p:cTn id="${next()}" dur="1" fill="hold">${cond}</p:cTn>` +
      `<p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl>` +
      `<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr>` +
      `<p:to><p:strVal val="${visible ? 'visible' : 'hidden'}"/></p:to></p:set></p:childTnLst></p:cTn></p:par>`
    );
  };

  const root = next();
  const seqs = triggers.map(({ on, show = [], hide = [] }) => {
    const [seq, outer, inner] = [next(), next(), next()];
    const effects = [...show.map((s) => [s, true]), ...hide.map((s) => [s, false])]
      .map(([s, v], i) => effect(s, v, i === 0))
      .join('');
    return (
      `<p:seq concurrent="1" nextAc="seek"><p:cTn id="${seq}" restart="whenNotActive" fill="hold" ` +
      `evtFilter="cancelBubble" nodeType="interactiveSeq"><p:stCondLst>${click(on)}</p:stCondLst>` +
      `<p:endSync evt="end" delay="0"><p:rtn val="all"/></p:endSync><p:childTnLst>` +
      `<p:par><p:cTn id="${outer}" fill="hold">${cond}<p:childTnLst>` +
      `<p:par><p:cTn id="${inner}" fill="hold">${cond}<p:childTnLst>${effects}</p:childTnLst></p:cTn></p:par>` +
      `</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn>` +
      `<p:nextCondLst>${click(on)}</p:nextCondLst></p:seq>`
    );
  });

  const builds = [...groups].flatMap(([spid, n]) =>
    Array.from({ length: n }, (_, g) => `<p:bldP spid="${spid}" grpId="${g}" animBg="1"/>`),
  );
  return (
    `<p:timing><p:tnLst><p:par><p:cTn id="${root}" dur="indefinite" restart="never" nodeType="tmRoot">` +
    `<p:childTnLst>${seqs.join('')}</p:childTnLst></p:cTn></p:par></p:tnLst>` +
    `<p:bldLst>${builds.join('')}</p:bldLst></p:timing>`
  );
}
