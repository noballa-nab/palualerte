/* ---------- PaluAlerte 4.4 : phases B et C du projet d'analyse ----------
   B : diaporama de communication orale et poster A0, au format PowerPoint modifiable (PptxGenJS) ; peu de texte sur
       les diapositives, explications dans les notes de l'orateur.
   C : lecture des fichiers Stata (.dta, formats 113 à 119) et SPSS (.sav, avec ou sans compression par octets),
       et fusion de plusieurs fichiers par une clé commune. */

/* ===== C1. Lecture des fichiers Stata (.dta) ===== */
function readDTA(buf) { const u8 = new Uint8Array(buf), dv = new DataView(buf), td = new TextDecoder('utf-8'), tf = new TextDecoder('utf-8', { fatal: true }), tl0 = new TextDecoder('latin1'), tl = { decode: b => { try { return tf.decode(b); } catch (e) { return tl0.decode(b); } } }; // anciens formats : UTF-8 si valide, sinon Latin-1
  const str = (o, n, dec) => { let e = o; while (e < o + n && u8[e] !== 0) e++; return (dec || td).decode(u8.subarray(o, e)); };
  const head = td.decode(u8.subarray(0, 11));
  if (head === '<stata_dta>') { // formats 117, 118, 119
    const find = (tag, from) => { const t = new TextEncoder().encode(tag); outer: for (let i = from || 0; i < u8.length - t.length; i++) { for (let j = 0; j < t.length; j++) if (u8[i + j] !== t[j]) continue outer; return i; } return -1; };
    let p = find('<release>') + 9; const rel = +td.decode(u8.subarray(p, p + 3)); p = find('<byteorder>') + 11; const le = td.decode(u8.subarray(p, p + 3)) === 'LSF';
    const u16 = o => dv.getUint16(o, le), u32 = o => dv.getUint32(o, le), u64 = o => Number(dv.getBigUint64(o, le));
    p = find('<K>') + 3; const K = rel === 119 ? u32(p) : u16(p); p = find('<N>') + 3; const N = rel === 117 ? u32(p) : u64(p);
    p = find('<map>') + 5; const map = Array.from({ length: 14 }, (_, i) => u64(p + 8 * i));
    const nl = rel === 117 ? 33 : 129, fl = rel === 117 ? 49 : 57, ll = rel === 117 ? 81 : 321;
    const types = Array.from({ length: K }, (_, i) => u16(map[2] + 16 + 2 * i)), names = Array.from({ length: K }, (_, i) => str(map[3] + 10 + nl * i, nl)), vlab = Array.from({ length: K }, (_, i) => str(map[6] + 19 + nl * i, nl));
    const w = t => t <= 2045 ? t : t === 32768 ? 8 : t === 65526 ? 8 : t === 65527 ? 4 : t === 65528 ? 4 : t === 65529 ? 2 : 1, rw = types.reduce((s, t) => s + w(t), 0);
    // chaînes longues (strL)
    const strl = {}; { let q = map[10] + 7; while (td.decode(u8.subarray(q, q + 3)) === 'GSO') { const v = u32(q + 3), o = rel === 117 ? u32(q + 7) : u64(q + 7), q2 = q + (rel === 117 ? 11 : 15), t = u8[q2], len = u32(q2 + 1); strl[v + ':' + o] = t === 130 ? str(q2 + 5, len) : ''; q = q2 + 5 + len; } }
    const rows = []; let o = map[9] + 6; for (let r = 0; r < N; r++) { const row = []; for (let k = 0; k < K; k++) { const t = types[k]; let v;
        if (t <= 2045) v = str(o, t); else if (t === 32768) { const vv = rel === 117 ? u32(o) : u16(o), oo = rel === 117 ? u32(o + 4) : Number(dv.getBigUint64(o, le) >> 16n); v = strl[vv + ':' + oo] || ''; }
        else if (t === 65526) { v = dv.getFloat64(o, le); if (v > 8.988465674311579e307) v = null; } else if (t === 65527) { v = dv.getFloat32(o, le); if (v > 1.7014117331926443e38) v = null; }
        else if (t === 65528) { v = dv.getInt32(o, le); if (v > 2147483620) v = null; } else if (t === 65529) { v = dv.getInt16(o, le); if (v > 32740) v = null; } else { v = dv.getInt8(o); if (v > 100) v = null; }
        row.push(v); o += w(t); } rows.push(row); }
    const labels = {}; { let q = map[11] + 14; while (td.decode(u8.subarray(q, q + 5)) === '<lbl>') { const len = u32(q + 5), nm = str(q + 9, nl), b = q + 9 + nl + 3, n = u32(b), txl = u32(b + 4), offs = Array.from({ length: n }, (_, i) => u32(b + 8 + 4 * i)), vals = Array.from({ length: n }, (_, i) => dv.getInt32(b + 8 + 4 * n + 4 * i, le)), tx = b + 8 + 8 * n; labels[nm] = {}; vals.forEach((v, i) => labels[nm][v] = str(tx + offs[i], txl - offs[i])); q = q + 9 + len + 6; } }
    return { names, rows, vlab, labels, fmt: 'Stata ' + rel }; }
  // formats 113 à 115
  const rel = u8[0], le = u8[1] === 2, K = dv.getUint16(4, le), N = dv.getUint32(6, le), types = Array.from(u8.subarray(109, 109 + K)); let p = 109 + K;
  const names = Array.from({ length: K }, (_, i) => str(p + 33 * i, 33, tl)); p += 33 * K + 2 * (K + 1) + (rel >= 114 ? 49 : 12) * K; const vlab = Array.from({ length: K }, (_, i) => str(p + 33 * i, 33, tl)); p += 33 * K + 81 * K;
  while (true) { const t = u8[p], len = dv.getInt32(p + 1, le); p += 5; if (t === 0 && len === 0) break; p += len; }
  const w = t => t <= 244 ? t : t === 255 ? 8 : t === 254 ? 4 : t === 253 ? 4 : t === 252 ? 2 : 1, rows = [];
  for (let r = 0; r < N; r++) { const row = []; for (let k = 0; k < K; k++) { const t = types[k]; let v; if (t <= 244) v = str(p, t, tl); else if (t === 255) { v = dv.getFloat64(p, le); if (v > 8.988465674311579e307) v = null; } else if (t === 254) { v = dv.getFloat32(p, le); if (v > 1.7014117331926443e38) v = null; } else if (t === 253) { v = dv.getInt32(p, le); if (v > 2147483620) v = null; } else if (t === 252) { v = dv.getInt16(p, le); if (v > 32740) v = null; } else { v = dv.getInt8(p); if (v > 100) v = null; } row.push(v); p += w(t); } rows.push(row); }
  const labels = {}; while (p + 4 < u8.length) { const len = dv.getInt32(p, le), nm = str(p + 4, 33, tl), b = p + 40, n = dv.getInt32(b, le), txl = dv.getInt32(b + 4, le), offs = Array.from({ length: n }, (_, i) => dv.getInt32(b + 8 + 4 * i, le)), vals = Array.from({ length: n }, (_, i) => dv.getInt32(b + 8 + 4 * n + 4 * i, le)), tx = b + 8 + 8 * n; labels[nm] = {}; vals.forEach((v, i) => labels[nm][v] = str(tx + offs[i], txl - offs[i], tl)); p = b + len; }
  return { names, rows, vlab, labels, fmt: 'Stata ' + rel }; }

/* ===== C2. Lecture des fichiers SPSS (.sav) ===== */
function readSAV(buf) { const u8 = new Uint8Array(buf), dv = new DataView(buf), mag = new TextDecoder('latin1').decode(u8.subarray(0, 4)); if (mag === '$FL3') throw new Error(L('fichier SPSS compressé par zlib : enregistrez-le sans compression ou avec la compression standard', 'zlib-compressed SPSS file: save it uncompressed or with standard compression')); if (mag !== '$FL2') throw new Error(L('fichier SPSS non reconnu', 'unrecognised SPSS file'));
  const lc = dv.getInt32(64, true), le = lc === 2 || lc === 3, i32 = o => dv.getInt32(o, le), f64 = o => dv.getFloat64(o, le), comp = i32(72), ncase = i32(80), bias = f64(84); let p = 176, dec = new TextDecoder('utf-8');
  const vars = [], vl = [], longN = {}; let encSet = false;
  while (true) { const rt = i32(p); p += 4;
    if (rt === 2) { const type = i32(p), hasL = i32(p + 4), nmiss = i32(p + 8), name = new TextDecoder('latin1').decode(u8.subarray(p + 20, p + 28)).trim(); p += 28; let label = ''; if (hasL) { const n = i32(p); label = u8.subarray(p + 4, p + 4 + n); p += 4 + Math.ceil(n / 4) * 4; } p += Math.abs(nmiss) * 8; vars.push({ type, name, label }); }
    else if (rt === 3) { const n = i32(p); p += 4; const map = []; for (let i = 0; i < n; i++) { const val = f64(p), ln = u8[p + 8], lb = u8.subarray(p + 9, p + 9 + ln); map.push([val, lb]); p += 8 + Math.ceil((ln + 1) / 8) * 8; } const rt4 = i32(p), nv = i32(p + 4); p += 8; const idx = Array.from({ length: nv }, (_, i) => i32(p + 4 * i)); p += 4 * nv; vl.push({ map, idx }); }
    else if (rt === 6) { const n = i32(p); p += 4 + 80 * n; }
    else if (rt === 7) { const sub = i32(p), size = i32(p + 4), count = i32(p + 8), d = u8.subarray(p + 12, p + 12 + size * count);
      if (sub === 20) { const e = new TextDecoder('latin1').decode(d).trim().toLowerCase(); try { dec = new TextDecoder(e === 'windows-1252' ? 'windows-1252' : e); encSet = true; } catch (er) { } }
      if (sub === 13) new TextDecoder('latin1').decode(d).split('\t').forEach(kv => { const [a, b] = kv.split('='); if (a && b) longN[a.trim()] = b; });
      p += 12 + size * count; }
    else if (rt === 999) { p += 4; break; } else throw new Error(L('structure SPSS inattendue', 'unexpected SPSS structure')); }
  if (!encSet) dec = new TextDecoder('utf-8');
  // positions : une variable chaîne occupe plusieurs segments de 8 octets (enregistrements de continuation, type -1)
  const segs = []; vars.forEach((v, i) => { if (v.type !== -1) segs.push({ i, type: v.type, n: 1 }); else segs[segs.length - 1].n++; });
  const width = vars.length, real = segs.map(s => ({ name: longN[vars[s.i].name] || vars[s.i].name, type: s.type, n: s.n, pos: s.i }));
  const rows = [], sysmis = -Number.MAX_VALUE; let ci = 0, cmd = [];
  const next8 = () => { if (comp === 0) { const o = p; p += 8; return { raw: o }; }
    while (true) { if (ci >= cmd.length) { cmd = Array.from(u8.subarray(p, p + 8)); p += 8; ci = 0; } const c = cmd[ci++]; if (c === 0) continue; if (c === 252) return { end: true }; if (c === 253) { const o = p; p += 8; return { raw: o }; } if (c === 254) return { spaces: true }; if (c === 255) return { miss: true }; return { val: c - bias }; } };
  for (let r = 0; r < (ncase >= 0 ? ncase : 1e9); r++) { const cells = []; let end = false; for (let k = 0; k < width; k++) { const c = next8(); if (c.end) { end = true; break; } cells.push(c); } if (end || cells.length < width) break;
    rows.push(real.map(v => { if (v.type === 0) { const c = cells[v.pos]; if (c.miss) return null; const x = c.raw !== undefined ? f64(c.raw) : c.val; return x === sysmis ? null : x; }
      const parts = []; for (let s = 0; s < v.n; s++) { const c = cells[v.pos + s]; parts.push(c.raw !== undefined ? u8.subarray(c.raw, c.raw + 8) : new Uint8Array(8).fill(32)); } const all = new Uint8Array(parts.reduce((a, b) => a + b.length, 0)); let q = 0; parts.forEach(b => { all.set(b, q); q += b.length; }); return dec.decode(all.subarray(0, v.type)).trimEnd(); })); if (p >= u8.length) break; }
  const labels = {}, vlab = real.map(() => ''); vl.forEach((g, gi) => { const nm = 'L' + gi; labels[nm] = {}; g.map.forEach(([val, lb]) => labels[nm][val] = dec.decode(lb).trim()); g.idx.forEach(ix => { const k = real.findIndex(v => v.pos === ix - 1); if (k >= 0) vlab[k] = nm; }); });
  return { names: real.map(v => v.name), rows, vlab, labels, fmt: 'SPSS' }; }
// Conversion en texte CSV (séparateur ;) ; les étiquettes de valeurs remplacent les codes
function statToCSV(S) { const cell = v => v === null || v === undefined ? '' : String(v).replace(/[;\n\r]/g, ' ');
  return S.names.join(';') + '\n' + S.rows.map(r => r.map((v, k) => { const lb = S.vlab[k] && S.labels[S.vlab[k]]; return cell(lb && v !== null && lb[v] !== undefined ? lb[v] : v); }).join(';')).join('\n'); }
// readAnyFile étendu : Stata et SPSS
const readAnyFile0 = readAnyFile;
readAnyFile = async function (file) { if (/\.dta$/i.test(file.name)) return statToCSV(readDTA(await file.arrayBuffer())); if (/\.sav$/i.test(file.name)) return statToCSV(readSAV(await file.arrayBuffer())); return readAnyFile0(file); };

/* ===== C3. Fusion de deux fichiers par une clé commune ===== */
function mergeData(A, B) { const fr = LANG === 'fr', ka = A.cols.map(c => c.key), common = B.cols.filter(c => ka.includes(c.key));
  if (!common.length) throw new Error(L('aucune colonne commune : renommez la colonne de liaison (par exemple « prefecture » ou « annee ») de façon identique dans les deux fichiers', 'no common column: give the linking column (e.g. "prefecture" or "year") the same name in both files'));
  const zone = common.filter(c => ['zone', 'text', 'cat'].includes(c.type) || /zone|prefect|district|region|commune|pays|country|id|code/.test(c.key)), time = common.filter(c => ['year', 'date'].includes(c.type) || /annee|year|mois|month|date|periode/.test(c.key));
  let keys = [...(zone.length ? [zone[0].key] : []), ...(time.length ? [time[0].key] : [])]; if (!keys.length) keys = [common[0].key];
  const kv = (D, i) => keys.map(k => norm(D.cols.find(c => c.key === k).raw[i])).join('|'), idxB = new Map(); B.cols[0].raw.forEach((_, i) => { const k = kv(B, i); if (!idxB.has(k)) idxB.set(k, i); });
  const add = B.cols.filter(c => !keys.includes(c.key)), names = A.cols.map(c => c.name).concat(add.map(c => ka.includes(c.key) ? c.name + '_2' : c.name));
  let hit = 0; const miss = []; const lines = A.cols[0].raw.map((_, i) => { const j = idxB.get(kv(A, i)); if (j !== undefined) hit++; else miss.push(keys.map(k => A.cols.find(c => c.key === k).raw[i]).join(' / ')); return A.cols.map(c => c.raw[i]).concat(add.map(c => j === undefined ? '' : c.raw[j])).map(v => v === undefined || v === null ? '' : String(v).replace(/;/g, ',')).join(';'); });
  const text = names.join(';') + '\n' + lines.join('\n'), out = prjParseData(text, A.name + ' + ' + B.name);
  out.merge = { keys: keys.map(k => A.cols.find(c => c.key === k).name), hit, n: A.n, miss: miss.slice(0, 10), nMiss: miss.length, added: add.length };
  return out; }

/* ===== B. Diaporama et poster (PowerPoint modifiable) ===== */
const clip = (s, n) => { s = stripTags(String(s || '')).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s\S*$/, '') + '…' : s; };
const vShort = r => r.err ? L('non testée', 'not tested') : r.verdict === 'ok' ? L('soutenue', 'supported') : r.verdict === 'contra' ? L('contredite', 'contradicted') : L('non soutenue', 'not supported');
async function prjFigImages() { const out = {}; for (const id of Object.keys(FIG).filter(k => /^pj(O|H|S)/.test(k))) { try { out[id] = await figPNG(id, 150, 16); } catch (e) { } } return out; }
async function exportPptx(kind) { const st = $('pjPptSt'), say = m => { if (st) { st.className = 'status'; st.textContent = m; } };
  if (!PRJ.res || !PRJ.rep) throw new Error(L('lancez d\'abord les analyses', 'run the analyses first'));
  say(L('Préparation des figures…', 'Preparing figures…')); await loadLib('pptx'); const IMG = await prjFigImages(), M = PRJ.meta, R = PRJ.res, D = PRJ.data, fr = LANG === 'fr', C1 = '1F4E79', GR = '555555', F = 'Calibri';
  const pptx = new PptxGenJS(); pptx.author = M.auteurs || ''; pptx.title = M.titre || '';
  const firstImg = pre => Object.keys(IMG).find(k => k.startsWith(pre)), fit = (im, x, y, w, h) => { const r = im.h / im.w; let ww = w, hh = w * r; if (hh > h) { hh = h; ww = h / r; } return { data: im.url, x: x + (w - ww) / 2, y, w: ww, h: hh }; };
  const objText = ob => objBlocks(ob, 'tmp').filter(b => b.p).map(b => stripTags(b.p)).join(' ');
  if (kind === 'slides') { pptx.layout = 'LAYOUT_16x9';
    const S = (title, notes) => { const s = pptx.addSlide(); s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 10, h: 0.08, fill: { color: C1 } }); if (title) s.addText(title, { x: 0.5, y: 0.25, w: 9, h: 0.7, fontFace: F, fontSize: 26, bold: true, color: C1 }); if (notes) s.addNotes(stripTags(notes)); return s; };
    const bullets = (s, arr, y, size) => s.addText(arr.map(t => ({ text: t, options: { bullet: true } })), { x: 0.6, y: y || 1.2, w: 8.8, h: 3.9, fontFace: F, fontSize: size || 20, color: '222222', valign: 'top', paraSpaceAfter: 8 });
    let s = pptx.addSlide(); s.background = { color: C1 }; s.addText(clip(M.titre, 140), { x: 0.6, y: 1.3, w: 8.8, h: 1.8, fontFace: F, fontSize: 30, bold: true, color: 'FFFFFF' }); s.addText(clip(M.auteurs, 120), { x: 0.6, y: 3.3, w: 8.8, h: 0.6, fontFace: F, fontSize: 16, color: 'DDE6F0' }); s.addText(`${NATURES()[M.nature] || ''} · ${new Date().toLocaleDateString(fr ? 'fr-FR' : 'en-GB')}`, { x: 0.6, y: 4.6, w: 8.8, h: 0.4, fontFace: F, fontSize: 12, color: 'DDE6F0' }); s.addNotes(stripTags(fr ? `Présentez-vous, puis le sujet en une phrase. Par exemple : « Nous avons étudié ${clip(M.question || M.titre, 200)} »` : `Introduce yourself, then the topic in one sentence.`));
    S(fr ? 'Question de recherche' : 'Research question', M.problematique).addText(clip(M.question || M.problematique, 220), { x: 0.8, y: 1.6, w: 8.4, h: 2.4, fontFace: F, fontSize: 24, color: '222222', italic: true, valign: 'middle' });
    bullets(S(fr ? 'Objectifs' : 'Objectives', (fr ? 'Objectif général : ' : 'General objective: ') + (M.objectif_general || '')), (M.objectifs || []).map((o, i) => `OS${i + 1}. ${clip(o, 110)}`));
    bullets(S(fr ? 'Hypothèses' : 'Hypotheses', fr ? 'Chaque hypothèse est testée dans la suite de la présentation.' : 'Each hypothesis is tested later in the talk.'), (M.hypotheses || []).map(h => `${h.id}. ${clip(h.texte, 110)}`));
    const mt = [M.type_etude && (fr ? 'Étude : ' : 'Design: ') + M.type_etude, (fr ? 'Données : ' : 'Data: ') + `${D.n} ${fr ? 'unités' : 'units'}${M.unite ? ' (' + M.unite + ')' : ''}`, M.lieu && (fr ? 'Lieu : ' : 'Place: ') + M.lieu + (M.periode ? ', ' + M.periode : ''), fr ? 'Modèles adaptés au résultat, IC 95 %' : 'Outcome-specific models, 95% CI'].filter(Boolean);
    bullets(S(fr ? 'Méthodes' : 'Methods', stripTags((PRJ.rep.sections.find(x => /Méthodes|Methods/.test(x.title)) || { blocks: [{ p: '' }] }).blocks[0].p || '') + ' ' + (fr ? `Analyses réalisées avec PaluAlerte ${CONFIG.version} (doi : ${CONFIG.doi}).` : `Analyses performed with PaluAlerte ${CONFIG.version} (doi: ${CONFIG.doi}).`)), mt);
    (D.scales || []).forEach((e, si) => { if (!e.cr) return; const s6 = S(`${fr ? 'Fiabilité' : 'Reliability'} : ${clip(e.nom, 50)}`, (fr ? `Alpha de Cronbach = ${fmt(e.cr.alpha, 2)} (${alphaTxt(e.cr.alpha)}), ${e.items.length} items, n = ${e.cr.n}.` : `Cronbach alpha = ${fmt(e.cr.alpha, 2)} (${alphaTxt(e.cr.alpha)}), ${e.items.length} items, n = ${e.cr.n}.`) + (e.rev.length ? (fr ? ' Items inversés : ' : ' Reversed items: ') + e.rev.join(', ') + '.' : '')); if (IMG['pjS' + si]) s6.addImage(fit(IMG['pjS' + si], 0.6, 1.1, 8.8, 3.8)); s6.addText(`α = ${fmt(e.cr.alpha, 2)} (${alphaTxt(e.cr.alpha)})`, { x: 0.6, y: 4.95, w: 8.8, h: 0.4, fontFace: F, fontSize: 16, color: GR, align: 'center' }); });
    R.obj.forEach(ob => { const k = firstImg('pjO' + ob.i + '_'), bl = objBlocks(ob, 'tmp'), tb = bl.find(b => b.table), s2 = S(`OS${ob.i + 1}. ${clip(ob.o, 60)}`, objText(ob) + (tb && tb.table.note ? ' ' + stripTags(tb.table.note) : ''));
      if (k) s2.addImage(fit(IMG[k], 0.6, 1.1, 8.8, 4.3));
      else if (tb) { const T = tb.table; s2.addText(stripTags(T.caption), { x: 0.6, y: 1.05, w: 8.8, h: 0.4, fontFace: F, fontSize: 14, color: GR }); s2.addTable([T.head.map(h => ({ text: stripTags(h), options: { bold: true, color: 'FFFFFF', fill: { color: C1 } } }))].concat(T.rows.slice(0, 8).map(r => r.map(c => stripTags(String(c))))), { x: 0.6, y: 1.5, w: 8.8, fontFace: F, fontSize: 14, border: { type: 'solid', color: 'BBBBBB', pt: 0.5 } }); if (T.note) s2.addText(clip(T.note, 120), { x: 0.6, y: 4.9, w: 8.8, h: 0.4, fontFace: F, fontSize: 12, color: GR }); }
      else s2.addText(clip(objText(ob), 300), { x: 0.6, y: 1.2, w: 8.8, h: 3.8, fontFace: F, fontSize: 18, color: '222222', valign: 'top' }); });
    const s3 = S(fr ? 'Vérification des hypothèses' : 'Hypothesis testing', R.hyp.map(hypSentence).join(' '));
    s3.addTable([[fr ? 'Hypothèse' : 'Hypothesis', fr ? 'Effet (IC 95 %)' : 'Effect (95% CI)', 'p', fr ? 'Conclusion' : 'Conclusion'].map(t => ({ text: t, options: { bold: true, color: 'FFFFFF', fill: { color: C1 } } }))].concat(R.hyp.map(r => [r.h.id, r.err ? '–' : effLabel(r).replace(/ par .*$| per .*$/, ''), r.err ? '–' : fmtP(r.p), vShort(r)])), { x: 0.6, y: 1.2, w: 8.8, fontFace: F, fontSize: 16, border: { type: 'solid', color: 'BBBBBB', pt: 0.5 }, colW: [1.4, 3.4, 1.2, 2.8] });
    R.hyp.forEach((r, k) => { if (!IMG['pjH' + k]) return; const s4 = S(`${r.h.id} : ${vShort(r)}`, hypSentence(r)); s4.addImage(fit(IMG['pjH' + k], 0.6, 1.1, 8.8, 3.7)); if (!r.err) s4.addText(`${effLabel(r)}, p ${pEq(r.p)}`, { x: 0.6, y: 4.9, w: 8.8, h: 0.4, fontFace: F, fontSize: 14, color: GR, align: 'center' }); });
    bullets(S(fr ? 'À retenir' : 'Take-home messages', (fr ? 'Points à discuter avec le public : ' : 'Points to discuss: ') + discussPoints().join(' ')), R.hyp.map(r => `${r.h.id} : ${vShort(r)}`), 1.3, 22);
    const s5 = pptx.addSlide(); s5.background = { color: C1 }; s5.addText(fr ? 'Merci de votre attention' : 'Thank you', { x: 0.5, y: 2, w: 9, h: 1, fontFace: F, fontSize: 34, bold: true, color: 'FFFFFF', align: 'center' }); s5.addText(clip(M.auteurs, 120), { x: 0.5, y: 3.1, w: 9, h: 0.5, fontFace: F, fontSize: 14, color: 'DDE6F0', align: 'center' });
    await pptx.writeFile({ fileName: 'communication_' + norm(M.titre || 'projet').slice(0, 30) + '.pptx' }); }
  else { // poster A0 portrait (84,1 × 118,9 cm)
    pptx.defineLayout({ name: 'A0P', width: 33.11, height: 46.81 }); pptx.layout = 'A0P'; const s = pptx.addSlide(), W = 33.11, m = 1, cw = (W - 3 * m) / 2;
    s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: W, h: 6.2, fill: { color: C1 } }); s.addText(clip(M.titre, 180), { x: m, y: 0.6, w: W - 2 * m, h: 3.6, fontFace: F, fontSize: 80, bold: true, color: 'FFFFFF', valign: 'middle' }); s.addText(clip(M.auteurs, 160), { x: m, y: 4.3, w: W - 2 * m, h: 1.4, fontFace: F, fontSize: 40, color: 'DDE6F0' });
    const box = (title, body, x, y, w, h, size) => { s.addText(title, { x, y, w, h: 1, fontFace: F, fontSize: 48, bold: true, color: C1 }); s.addShape(pptx.ShapeType.line, { x, y: y + 1.05, w, h: 0, line: { color: C1, width: 3 } }); s.addText(body, { x, y: y + 1.3, w, h: h - 1.3, fontFace: F, fontSize: size || 30, color: '222222', valign: 'top', paraSpaceAfter: 10 }); };
    const L1 = m, R1 = 2 * m + cw; let y = 7;
    box(fr ? 'Introduction' : 'Introduction', clip(M.problematique || M.question, 520), L1, y, cw, 9); y += 9.4;
    box(fr ? 'Objectifs' : 'Objectives', (M.objectifs || []).map((o, i) => ({ text: `OS${i + 1}. ${clip(o, 120)}`, options: { bullet: true } })), L1, y, cw, 7.5); y += 7.9;
    box(fr ? 'Hypothèses' : 'Hypotheses', (M.hypotheses || []).map(h => ({ text: `${h.id}. ${clip(h.texte, 120)}`, options: { bullet: true } })), L1, y, cw, 8); y += 8.4;
    box(fr ? 'Méthodes' : 'Methods', [M.type_etude, `${D.n} ${fr ? 'unités' : 'units'}${M.unite ? ' (' + M.unite + ')' : ''}`, M.lieu && M.lieu + (M.periode ? ', ' + M.periode : ''), fr ? 'Modèle selon la nature des variables : régressions binomiale négative, logistique ou linéaire, khi-deux, Kruskal-Wallis, alpha de Cronbach ; IC 95 %' : 'Model by variable type: negative binomial, logistic or linear regression, chi-square, Kruskal-Wallis, Cronbach alpha; 95% CI', fr ? `Analyses : PaluAlerte ${CONFIG.version}` : `Analyses: PaluAlerte ${CONFIG.version}`].filter(Boolean).map(t => ({ text: t, options: { bullet: true } })), L1, y, cw, 10);
    let yr = 7; s.addText(fr ? 'Résultats' : 'Results', { x: R1, y: yr, w: cw, h: 1, fontFace: F, fontSize: 48, bold: true, color: C1 }); s.addShape(pptx.ShapeType.line, { x: R1, y: yr + 1.05, w: cw, h: 0, line: { color: C1, width: 3 } }); yr += 1.4;
    const mapK = firstImg('pjO0_map') || firstImg('pjO'); if (mapK) { const im = fit(IMG[mapK], R1, yr, cw, 11); s.addImage(im); yr += im.h + 0.4; }
    s.addTable([[fr ? 'Hypothèse' : 'Hypothesis', fr ? 'Effet (IC 95 %)' : 'Effect (95% CI)', 'p', fr ? 'Conclusion' : 'Conclusion'].map(t => ({ text: t, options: { bold: true, color: 'FFFFFF', fill: { color: C1 } } }))].concat(R.hyp.map(r => [r.h.id, r.err ? '–' : effLabel(r).replace(/ par .*$| per .*$/, ''), r.err ? '–' : fmtP(r.p), vShort(r)])), { x: R1, y: yr, w: cw, fontFace: F, fontSize: 26, border: { type: 'solid', color: 'BBBBBB', pt: 1 }, colW: [2.6, 6.2, 2.2, cw - 11] }); yr += 1.1 * (R.hyp.length + 1) + 0.6;
    const hk = Object.keys(IMG).find(k => /^pjH/.test(k)); if (hk && yr < 33) { const im = fit(IMG[hk], R1, yr, cw, Math.min(9, 36 - yr)); s.addImage(im); yr += im.h + 0.4; }
    box(fr ? 'Conclusion' : 'Conclusion', R.hyp.map(r => ({ text: `${r.h.id} : ${vShort(r)}`, options: { bullet: true } })), R1, Math.max(yr, 34), cw, 8);
    s.addShape(pptx.ShapeType.rect, { x: 0, y: 44.6, w: W, h: 2.21, fill: { color: 'EEF2F7' } }); s.addText(clip((fr ? 'Sources : ' : 'Sources: ') + ((M.sources || []).join(' ; ') || D.name) + (fr ? ` · Analyses réalisées avec PaluAlerte ${CONFIG.version}, doi : ${CONFIG.doi}` : ` · Analyses performed with PaluAlerte ${CONFIG.version}, doi: ${CONFIG.doi}`), 420), { x: m, y: 44.8, w: W - 2 * m, h: 1.8, fontFace: F, fontSize: 22, color: GR, valign: 'middle' });
    await pptx.writeFile({ fileName: 'poster_A0_' + norm(M.titre || 'projet').slice(0, 30) + '.pptx' }); }
  say(L('Fichier PowerPoint téléchargé : textes et images restent modifiables.', 'PowerPoint file downloaded: texts and images remain editable.')); }
