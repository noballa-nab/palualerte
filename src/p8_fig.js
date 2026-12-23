/* ===================== Figures exportables et rapports (Word, PDF, PNG 300 dpi) ===================== */
// docx 8.5.0 est intégrée à la page (bloc « lib-docx », licence MIT, voir THIRD_PARTY.md) ; jszip, xlsx et pptxgenjs restent sur CDN jusqu'à l'étape E
const LIBS = { jszip: 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js', xlsx: 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', pptx: 'https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js' };
const _loaded = {};
function loadLib(k) { if (_loaded[k]) return _loaded[k]; const emb = document.getElementById('lib-' + k);
  // Bibliothèque intégrée : on exécute son texte une seule fois, sans aucun appel réseau
  if (emb) { _loaded[k] = new Promise((res, rej) => { try { const s = document.createElement('script'); s.textContent = emb.textContent; document.head.appendChild(s); if (k === 'docx' && !window.docx) throw new Error('docx'); res(); } catch (e) { delete _loaded[k]; rej(new Error((LANG === 'fr' ? 'Bibliothèque intégrée illisible : ' : 'Embedded library unreadable: ') + k)); } }); return _loaded[k]; }
  if (!LIBS[k]) return Promise.reject(new Error((LANG === 'fr' ? 'Bibliothèque absente : ' : 'Library missing: ') + k));
  _loaded[k] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = LIBS[k]; s.onload = res; s.onerror = () => { delete _loaded[k]; rej(new Error((LANG === 'fr' ? 'Bibliothèque non chargée (connexion ?) : ' : 'Library not loaded (connection?): ') + k)); }; document.head.appendChild(s); }); return _loaded[k]; }
const whiteBg = { id: 'whiteBg', beforeDraw: c => { const x = c.ctx; x.save(); x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.restore(); } };
// Figure dessinée sur un canevas (carte de chaleur, etc.) : draw(ctx, w, h)
function mkCanvasFig(id, draw, w, h, meta) { FIG[id] = Object.assign({ kind: 'canvas', draw, w, h }, meta || {}); const el = $(id); if (!el) return; const s = window.devicePixelRatio || 1;
  el.width = w * s; el.height = h * s; el.style.width = '100%'; el.style.maxWidth = w + 'px'; const ctx = el.getContext('2d'); ctx.scale(s, s); draw(ctx, w, h); }
function regSvgFig(id, getSvg, meta) { FIG[id] = Object.assign({ kind: 'svg', getSvg }, meta || {}); }
// Rendu PNG d'une figure du registre à la résolution demandée (300 dpi pour 16 cm de large par défaut)
async function figPNG(id, dpi = 300, widthCm = 16) {
  const f = FIG[id]; if (!f) throw new Error('figure ' + id); const cssW = Math.round(widthCm / 2.54 * 96), scale = dpi / 96;
  if (f.kind === 'chart') {
    const live = charts[id], ratio = live && live.canvas && live.canvas.clientWidth ? live.canvas.clientHeight / live.canvas.clientWidth : 0.58, cssH = Math.round(cssW * Math.min(Math.max(ratio, 0.35), 1.2));
    const holder = document.createElement('div'); holder.style.cssText = `position:fixed;left:-20000px;top:0;width:${cssW}px;height:${cssH}px`; document.body.appendChild(holder);
    const cv = document.createElement('canvas'); cv.width = cssW; cv.height = cssH; holder.appendChild(cv);
    const cfg = deepClone(f.cfg); cfg.options = Object.assign({}, cfg.options, { responsive: false, maintainAspectRatio: false, animation: false, devicePixelRatio: scale });
    cfg.plugins = (cfg.plugins || []).concat([whiteBg]); const ch = new Chart(cv, cfg); ch.draw(); const url = cv.toDataURL('image/png'); ch.destroy(); holder.remove();
    return { url, w: cssW, h: cssH };
  }
  if (f.kind === 'canvas') { const k = cssW / f.w, cssH = Math.round(f.h * k), cv = document.createElement('canvas'); cv.width = Math.round(cssW * scale); cv.height = Math.round(cssH * scale);
    const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.scale(scale * k, scale * k); f.draw(ctx, f.w, f.h); return { url: cv.toDataURL('image/png'), w: cssW, h: cssH }; }
  if (f.kind === 'svg') { const svg = f.getSvg(); if (!svg) throw new Error('svg ' + id); const vb = svg.viewBox.baseVal, cssH = Math.round(cssW * vb.height / vb.width), clone = svg.cloneNode(true);
    clone.setAttribute('width', vb.width); clone.setAttribute('height', vb.height); clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone));
    const img = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
    const cv = document.createElement('canvas'); cv.width = Math.round(cssW * scale); cv.height = Math.round(cssH * scale); const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.drawImage(img, 0, 0, cv.width, cv.height);
    return { url: cv.toDataURL('image/png'), w: cssW, h: cssH }; }
}
// Les fichiers PNG produits par le canevas ne portent pas de résolution : on ajoute un bloc pHYs (300 dpi) pour que Word et les éditeurs l'affichent à la bonne taille
function pngWithDpi(dataUrl, dpi) { const b = atob(dataUrl.split(',')[1]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  const ppm = Math.round(dpi / 0.0254), chunk = new Uint8Array(21), dv = new DataView(chunk.buffer); dv.setUint32(0, 9); chunk.set([112, 72, 89, 115], 4); dv.setUint32(8, ppm); dv.setUint32(12, ppm); chunk[16] = 1;
  let c = -1; const tbl = pngWithDpi.t || (pngWithDpi.t = Array.from({ length: 256 }, (_, n) => { let x = n; for (let k = 0; k < 8; k++) x = x & 1 ? 0xEDB88320 ^ (x >>> 1) : x >>> 1; return x >>> 0; }));
  for (let i = 4; i < 17; i++) c = tbl[(c ^ chunk[i]) & 255] ^ (c >>> 8); dv.setUint32(17, (c ^ -1) >>> 0);
  const out = new Uint8Array(u.length + 21); out.set(u.slice(0, 33)); out.set(chunk, 33); out.set(u.slice(33), 54); return out; }
function saveBlob(name, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }

/* ---- Modèle de rapport ----
   rep = { title, subtitle, sections: [{ title, blocks: [ {p}, {table:{caption, head, rows, note}}, {fig:{id, caption}} ] }] } */
// Numéro d'une section : numérotation propre au format académique (s._num, voir p28_academique.js), sinon 1, 2, 3…
const secNum = (s, i) => s._num !== undefined ? (s._num ? s._num + '. ' : '') : (i + 1) + '. ';
const capSep = rep => rep.academic ? (LANG === 'fr' ? ' :' : ':') : '.';
function renderReportHTML(rep) { if (rep.academic && typeof acadRefresh === 'function') acadRefresh(rep); let nF = (rep._f0 || 1) - 1, nT = (rep._t0 || 1) - 1; const rid = rep.academic && typeof acadReg === 'function' ? acadReg(rep) : 0;
  let h = `<div class="report"${rid ? ` data-acad="${rid}"` : ''}><h1 class="rt${rid ? ' acRepTitle" contenteditable="true" spellcheck="false" title="' + (LANG === 'fr' ? 'Titre modifiable' : 'Editable title') : ''}">${rep.title}</h1>${rep.subtitle ? '<p class="cap">' + rep.subtitle + '</p>' : ''}${rid && typeof acadBarHTML === 'function' ? acadBarHTML(rep) : ''}`;
  rep.sections.forEach((s, i) => { h += `<h2>${secNum(s, i)}${s.title}</h2>`;
    s.blocks.forEach(b => { if (b.h !== undefined) h += typeof acadHeadHTML === 'function' ? acadHeadHTML(b) : `<h3>${b.num ? b.num + ' ' : ''}${b.h}</h3>`;
      if (b.html) h += b.html; if (b.p) h += `<p>${b.p}</p>`; if (b.ul) h += '<ul>' + b.ul.map(x => '<li>' + x + '</li>').join('') + '</ul>';
      if (b.table) { nT++; const T = b.table; h += `<p class="tcap"><b>${LANG === 'fr' ? 'Tableau' : 'Table'} ${nT}${capSep(rep)}</b> ${T.caption}</p><div class="tw"><table><thead><tr>${T.head.map(x => '<th>' + x + '</th>').join('')}</tr></thead><tbody>${T.rows.map(r => '<tr>' + r.map(x => '<td>' + x + '</td>').join('') + '</tr>').join('')}</tbody></table></div>${T.note ? '<p class="cap">' + T.note + '</p>' : ''}`; }
      if (b.fig) { nF++; const F = b.fig; if (!F.ref) h += F.html ? F.html : `<div class="chart ${F.cls || ''}"><canvas id="${F.id}"></canvas></div>`; h += `<p class="fcap"><b>Figure ${nF}${capSep(rep)}</b> ${F.caption}</p>`; } }); });
  return h + '</div>'; }
const stripTags = s => String(s).replace(/<sup>(.*?)<\/sup>/g, '^$1').replace(/<sub>(.*?)<\/sub>/g, '$1').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
async function exportDocx(rep, fname, status) {
  const say = m => { if (status) { status.className = 'status'; status.textContent = m; } }; if (rep.academic && typeof acadRefresh === 'function') acadRefresh(rep);
  say(LANG === 'fr' ? 'Préparation du document Word…' : 'Preparing the Word document…'); await loadLib('docx');
  const d = window.docx, F = 'Times New Roman', run = (t, o = {}) => new d.TextRun(Object.assign({ text: t, font: F, size: 22 }, o));
  const para = (t, o = {}) => new d.Paragraph({ children: [run(stripTags(t), o.run || {})], spacing: { after: 120, line: 300 }, alignment: o.align || d.AlignmentType.JUSTIFIED });
  const kids = [new d.Paragraph({ children: [run(stripTags(rep.title), { bold: true, size: 28 })], alignment: d.AlignmentType.CENTER, spacing: { after: 120 } })];
  if (rep.subtitle) kids.push(new d.Paragraph({ children: [run(stripTags(rep.subtitle), { italics: true, size: 20 })], alignment: d.AlignmentType.CENTER, spacing: { after: 240 } }));
  let nF = (rep._f0 || 1) - 1, nT = (rep._t0 || 1) - 1; const border = { style: d.BorderStyle.SINGLE, size: 4, color: '999999' }, none = { style: d.BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  for (const [i, s] of rep.sections.entries()) {
    kids.push(new d.Paragraph({ heading: d.HeadingLevel.HEADING_1, children: [run(`${secNum(s, i)}${stripTags(s.title)}`, { bold: true, size: 24, color: '1F4E79' })], spacing: { before: 240, after: 120 }, keepNext: true }));
    for (const b of s.blocks) {
      if (b.h !== undefined) kids.push(new d.Paragraph({ heading: b.level === 3 ? d.HeadingLevel.HEADING_3 : d.HeadingLevel.HEADING_2, children: [run(`${b.num ? b.num + ' ' : ''}${stripTags(b.h)}`, { bold: true, size: b.level === 3 ? 22 : 23, color: '1F4E79', italics: b.level === 3 })], spacing: { before: 180, after: 80 }, keepNext: true }));
      if (b.p) kids.push(para(b.p));
      if (b.ul) b.ul.forEach(x => kids.push(new d.Paragraph({ children: [run(stripTags(x))], bullet: { level: 0 }, spacing: { after: 60 } })));
      if (b.table) { nT++; const T = b.table, nc = T.head.length, tw = 9638, cw = Math.floor(tw / nc);
        kids.push(new d.Paragraph({ children: [run(`${LANG === 'fr' ? 'Tableau' : 'Table'} ${nT}${capSep(rep)} `, { bold: true, size: 20 }), run(stripTags(T.caption), { size: 20 })], spacing: { before: 120, after: 60 }, keepNext: true }));
        const cell = (t, hdr, last) => new d.TableCell({ width: { size: cw, type: d.WidthType.DXA }, borders: { top: hdr ? border : none, bottom: hdr || last ? border : none, left: none, right: none },
          children: [new d.Paragraph({ children: [run(stripTags(t).replace(/^\s+/, '    '), { size: 18, bold: !!hdr || /<b>/.test(t) })], alignment: d.AlignmentType.LEFT })], margins: { top: 40, bottom: 40, left: 60, right: 60 } });
        kids.push(new d.Table({ width: { size: tw, type: d.WidthType.DXA }, columnWidths: new Array(nc).fill(cw), rows: [new d.TableRow({ tableHeader: true, children: T.head.map(x => cell(x, true)) })].concat(T.rows.map((r, ri) => new d.TableRow({ children: r.map(x => cell(x, false, ri === T.rows.length - 1)) }))) }));
        if (T.note) kids.push(new d.Paragraph({ children: [run(stripTags(T.note), { size: 18, italics: true })], spacing: { before: 60, after: 160 } })); else kids.push(new d.Paragraph({ children: [], spacing: { after: 120 } }));
      }
      if (b.fig) { nF++; say((LANG === 'fr' ? 'Figure ' : 'Figure ') + nF + '…');
        try { const im = await figPNG(b.fig.id, 300, 16), bytes = pngWithDpi(im.url, 300);
          kids.push(new d.Paragraph({ children: [new d.ImageRun({ data: bytes, transformation: { width: im.w, height: im.h } })], alignment: d.AlignmentType.CENTER, keepNext: true, spacing: { before: 120 } })); } catch (e) { kids.push(para('[Figure ' + nF + ' : ' + e.message + ']')); }
        kids.push(new d.Paragraph({ children: [run(`Figure ${nF}${capSep(rep)} `, { bold: true, size: 20 }), run(stripTags(b.fig.caption), { size: 20 })], spacing: { after: 200 } })); }
    }
  }
  kids.push(new d.Paragraph({ children: [run(stripTags(`${LANG === 'fr' ? 'Rapport produit avec' : 'Report produced with'} PaluAlerte ${CONFIG.version} (${CONFIG.auteur}, ${CONFIG.institution}), ${new Date().toLocaleDateString(LANG === 'fr' ? 'fr-FR' : 'en-GB')}. ${LANG === 'fr' ? 'Les interprétations automatiques sont à relire et à adapter par l\'auteur.' : 'Automatic interpretations must be reviewed and adapted by the author.'}`), { size: 18, italics: true, color: '555555' })], spacing: { before: 360 } }));
  const doc = new d.Document({ creator: CONFIG.auteur, title: stripTags(rep.title), styles: { default: { document: { run: { font: F, size: 22 } } } },
    sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1418, bottom: 1418, left: 1418, right: 1134 } } }, children: kids }] });
  const blob = await d.Packer.toBlob(doc); saveBlob(fname + '.docx', blob); say(LANG === 'fr' ? 'Document Word téléchargé.' : 'Word document downloaded.');
}
async function exportFigsZip(rep, fname, status) { const say = m => { if (status) { status.className = 'status'; status.textContent = m; } };
  if (rep.academic && typeof acadRefresh === 'function') acadRefresh(rep); await loadLib('jszip'); const z = new JSZip(); let n = (rep._f0 || 1) - 1;
  for (const s of rep.sections) for (const b of s.blocks) if (b.fig) { n++; say('Figure ' + n + '…'); try { const im = await figPNG(b.fig.id, 300, 16); z.file(`Figure_${String(n).padStart(2, '0')}_${norm(stripTags(b.fig.caption)).slice(0, 40)}.png`, pngWithDpi(im.url, 300)); } catch (e) { } }
  let nT = (rep._t0 || 1) - 1; for (const s of rep.sections) for (const b of s.blocks) if (b.table) { nT++; z.file(`Tableau_${String(nT).padStart(2, '0')}.csv`, '﻿' + [b.table.head].concat(b.table.rows).map(r => r.map(c => '"' + stripTags(c).replace(/"/g, '""') + '"').join(';')).join('\n')); }
  saveBlob(fname + '_figures_300dpi.zip', await z.generateAsync({ type: 'blob' })); const nf = n - (rep._f0 || 1) + 1, nt = nT - (rep._t0 || 1) + 1; say((LANG === 'fr' ? `${nf} figures (300 dpi) et ${nt} tableaux téléchargés.` : `${nf} figures (300 dpi) and ${nt} tables downloaded.`)); }
function printReport(containerId) { document.body.classList.add('print-report'); document.querySelectorAll('.print-target').forEach(e => e.classList.remove('print-target')); $(containerId).classList.add('print-target');
  const done = () => { document.body.classList.remove('print-report'); window.removeEventListener('afterprint', done); }; window.addEventListener('afterprint', done); setTimeout(() => window.print(), 100); }
function exportBar(prefix, rep, fname, containerId) {
  const h = `<div class="row noprint exportbar"><b>${LANG === 'fr' ? 'Exporter' : 'Export'} :</b>
    <button class="b primary" id="${prefix}Docx">Word (.docx)</button><button class="b" id="${prefix}Pdf">PDF</button><button class="b" id="${prefix}Png">${LANG === 'fr' ? 'Figures PNG 300 dpi + tableaux (ZIP)' : 'PNG figures 300 dpi + tables (ZIP)'}</button><span class="status" id="${prefix}Exp"></span></div>`;
  setTimeout(() => { const st = $(prefix + 'Exp'); const err = e => { st.className = 'status err'; st.textContent = e.message; };
    $(prefix + 'Docx').onclick = () => exportDocx(rep(), fname, st).catch(err); $(prefix + 'Png').onclick = () => exportFigsZip(rep(), fname, st).catch(err); $(prefix + 'Pdf').onclick = () => printReport(containerId); }, 0);
  return h; }

/* ---- Carte de chaleur (années × mois) dessinée sur canevas ---- */
function heatDraw(years, vals, opts) { // vals[yi][m]
  return (ctx, W, H) => { const L = 46, T = 24, R = 70, B = 26, cw = (W - L - R) / 12, ch = (H - T - B) / years.length, flat = vals.flat().filter(Number.isFinite);
    const lo = opts.min ?? Math.min(...flat), hi = opts.max ?? Math.max(...flat), pal = opts.pal || ['#f7fbff', '#deebf7', '#c6dbef', '#9ecae1', '#6baed6', '#4292c6', '#2171b5', '#08519c', '#08306b'];
    const col = v => { if (!Number.isFinite(v)) return '#eeeeee'; const t = Math.max(0, Math.min(0.9999, (v - lo) / ((hi - lo) || 1))); return pal[Math.floor(t * pal.length)]; };
    ctx.font = '10px Segoe UI, Arial, sans-serif'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#222';
    MOIS[LANG].forEach((m, j) => { ctx.textAlign = 'center'; ctx.fillText(m, L + cw * (j + .5), T - 10); });
    years.forEach((y, i) => { ctx.textAlign = 'right'; ctx.fillStyle = '#222'; ctx.fillText(y, L - 6, T + ch * (i + .5));
      for (let j = 0; j < 12; j++) { ctx.fillStyle = col(vals[i][j]); ctx.fillRect(L + cw * j, T + ch * i, cw - 1, ch - 1);
        if (ch >= 13 && Number.isFinite(vals[i][j]) && opts.labels !== false) { const t = (vals[i][j] - lo) / ((hi - lo) || 1); ctx.fillStyle = t > .55 ? '#fff' : '#222'; ctx.textAlign = 'center'; ctx.font = '9px Segoe UI, Arial, sans-serif'; ctx.fillText(fmt(vals[i][j], opts.dec ?? 0), L + cw * (j + .5), T + ch * (i + .5)); ctx.font = '10px Segoe UI, Arial, sans-serif'; } } });
    const gx = W - R + 14, gh = H - T - B; pal.forEach((c, k) => { ctx.fillStyle = c; ctx.fillRect(gx, T + gh * (1 - (k + 1) / pal.length), 14, gh / pal.length); });
    ctx.fillStyle = '#222'; ctx.textAlign = 'left'; ctx.fillText(fmt(hi, opts.dec ?? 0), gx + 18, T + 4); ctx.fillText(fmt(lo, opts.dec ?? 0), gx + 18, T + gh - 4);
    if (opts.unit) { ctx.save(); ctx.translate(W - 6, T + gh / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillText(opts.unit, 0, 0); ctx.restore(); } };
}
/* ---- Graphique en forêt (rapports de cotes, RR, IRR) en SVG ---- */
function forestSVG(rows, xlab, id) { // rows: {label, est, lo, hi, ref}
  const W = 640, rh = 20, T = 26, H = T + rows.length * rh + 34, L = 210, R = 120, v = rows.filter(r => !r.ref).flatMap(r => [r.lo, r.hi]).filter(x => Number.isFinite(x) && x > 0);
  const xmin = Math.min(0.5, ...v) * 0.9, xmax = Math.min(1e4, Math.max(2, ...v) * 1.1), sx = x => L + (W - L - R) * Math.log(Math.max(x, xmin) / xmin) / Math.log(xmax / xmin);
  let s = `<svg id="${id}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;max-width:${W}px;font-family:Segoe UI,Arial,sans-serif;font-size:11px"><rect width="${W}" height="${H}" fill="#fff"/>`;
  [0.25, 0.5, 1, 2, 4, 8, 16].filter(t => t >= xmin && t <= xmax).forEach(t => s += `<line x1="${sx(t)}" x2="${sx(t)}" y1="${T - 6}" y2="${H - 28}" stroke="${t === 1 ? '#555' : '#e2e2e2'}" ${t === 1 ? '' : 'stroke-dasharray="3 3"'}/><text x="${sx(t)}" y="${H - 14}" text-anchor="middle" fill="#444">${fmt(t, t < 1 ? 2 : 0)}</text>`);
  s += `<text x="${(L + W - R) / 2}" y="${H - 2}" text-anchor="middle" fill="#444">${xlab}</text><text x="${W - R + 8}" y="14" fill="#444" font-weight="bold">${LANG === 'fr' ? 'Estimation (IC 95 %)' : 'Estimate (95% CI)'}</text>`;
  rows.forEach((r, i) => { const y = T + i * rh + rh / 2; s += `<text x="${L - 8}" y="${y + 4}" text-anchor="end" fill="#222"${r.head ? ' font-weight="bold"' : ''}>${r.label}</text>`;
    if (r.ref) s += `<text x="${W - R + 8}" y="${y + 4}" fill="#777">${LANG === 'fr' ? 'référence' : 'reference'}</text>`;
    else if ([r.est, r.lo, r.hi].every(Number.isFinite)) { const c = r.lo > 1 ? '#a32b2b' : r.hi < 1 ? '#2e6b3f' : '#1f4e79';
      s += `<line x1="${sx(r.lo)}" x2="${sx(Math.min(r.hi, xmax))}" y1="${y}" y2="${y}" stroke="${c}" stroke-width="1.6"/><rect x="${sx(r.est) - 4}" y="${y - 4}" width="8" height="8" fill="${c}"/><text x="${W - R + 8}" y="${y + 4}" fill="#222">${fmt(r.est, 2)} (${fmt(r.lo, 2)}–${fmt(r.hi, 2)})</text>`; } });
  return s + '</svg>'; }
