/* ===================== Figures exportables et rapports (Word, PDF, PNG 300 dpi) ===================== */
// Bibliothèques de tiers (copies intactes des paquets npm, voir THIRD_PARTY.md) : docx 8.5.0, JSZip 3.10.1, SheetJS 0.18.5, PptxGenJS 3.12.0 ; Chart.js 4.4.1 est dans la page.
// - Fichier unique (dist/index.html, clé USB) : blocs « lib-… » dans la page, exécutés une seule fois au premier usage, sans aucun appel réseau.
// - Version servie par le Worker (dist/web.html) : liste LIB_NET ; texte pris dans la copie locale du service hors ligne (téléchargée en arrière-plan
//   après l'affichage) ou demandé au même site (/lib/…), empreinte SHA-256 vérifiée avant exécution.
const LIB_GLOBAL = { docx: 'docx', jszip: 'JSZip', xlsx: 'XLSX', pptx: 'PptxGenJS' }, LIB_NAME = { docx: 'docx', jszip: 'JSZip', xlsx: 'SheetJS', pptx: 'PptxGenJS' };
const _loaded = {};
function libRun(k, text) {
  // PptxGenJS embarque sa propre copie de JSZip (3.5.0) et la place dans window.JSZip : la version 3.10.1 déjà chargée est rétablie (PptxGenJS garde sa copie interne)
  const zip0 = k === 'pptx' ? window.JSZip : undefined;
  const s = document.createElement('script'); s.textContent = text; document.head.appendChild(s);
  if (k === 'pptx') { if (zip0) window.JSZip = zip0; else delete window.JSZip; }
  if (!window[LIB_GLOBAL[k]]) throw new Error((LANG === 'fr' ? 'Bibliothèque illisible : ' : 'Library unreadable: ') + LIB_NAME[k]); }
const libSha = async buf => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', buf)), b => b.toString(16).padStart(2, '0')).join('');
// Avis passager en bas de l'écran (téléchargement d'une bibliothèque au moment de l'export) ; renvoie la fonction qui le retire
function libNote(msg) { let n = document.getElementById('libNote'); if (!n) { n = document.createElement('div'); n.id = 'libNote'; n.setAttribute('role', 'status');
    n.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);max-width:90%;background:var(--deep,#083a50);color:#fff;padding:8px 14px;border-radius:6px;font-size:14px;z-index:9999;box-shadow:0 2px 8px rgba(0,0,0,.3)'; document.body.appendChild(n); }
  n.textContent = msg; return () => { if (n.textContent === msg) n.remove(); }; }
async function libFetch(k) { const B = window.LIB_NET[k], nm = LIB_NAME[k], fr = LANG === 'fr';
  const hit = 'caches' in window ? await caches.match(B.p).catch(() => null) : null; let done = null, res = hit;
  if (!hit) done = libNote(fr ? `Téléchargement de ${nm} (${B.ko} Ko) : le téléchargement en arrière-plan des bibliothèques n'est pas encore terminé ; l'export continue dès qu'il est fini.` : `Downloading ${nm} (${B.ko} KB): the background download of the libraries is not finished yet; the export continues as soon as it is done.`);
  try {
    if (!res) { try { res = await fetch(B.p); } catch (e) { res = null; } }
    if (!res || !res.ok) throw new Error(fr ? `${nm} n'est pas encore téléchargée sur cet appareil et la connexion manque. Le mode hors ligne est complet après une première ouverture en ligne de quelques minutes : reconnectez-vous, puis relancez l'export.` : `${nm} is not downloaded on this device yet and there is no connection. Offline mode is complete after a first online visit of a few minutes: reconnect, then run the export again.`);
    let buf = await res.arrayBuffer();
    // Empreinte inattendue (copie abîmée en chemin, puis gardée par le navigateur) : copies locales effacées, un seul nouvel essai sans cache
    if (await libSha(buf) !== B.sha) { try { for (const n of await caches.keys()) await (await caches.open(n)).delete(B.p);
        const r2 = await fetch(B.p, { cache: 'reload' }); buf = r2.ok ? await r2.arrayBuffer() : new ArrayBuffer(0); } catch (e) { buf = new ArrayBuffer(0); } }
    if (await libSha(buf) !== B.sha) throw new Error(fr ? `${nm} : empreinte SHA-256 inattendue, fichier refusé et non exécuté (copie altérée en chemin ?). Réessayez plus tard ou depuis une autre connexion.` : `${nm}: unexpected SHA-256 checksum, file refused and not run (copy altered on the way?). Try again later or from another connection.`);
    libRun(k, new TextDecoder().decode(buf)); }
  finally { if (done) done(); } }
function loadLib(k) { if (_loaded[k]) return _loaded[k]; const emb = document.getElementById('lib-' + k);
  if (!LIB_GLOBAL[k] || (!emb && !(window.LIB_NET && window.LIB_NET[k]))) return Promise.reject(new Error((LANG === 'fr' ? 'Bibliothèque absente : ' : 'Library missing: ') + k));
  _loaded[k] = (emb ? new Promise(res => { libRun(k, emb.textContent); res(); }) : libFetch(k)).catch(e => { delete _loaded[k]; throw e; });
  return _loaded[k]; }
const whiteBg = { id: 'whiteBg', beforeDraw: c => { const x = c.ctx; x.save(); x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.restore(); } };
// Figure dessinée sur un canevas (carte de chaleur, etc.) : draw(ctx, w, h)
/* ---- Thème des figures des rapports académiques (étape E2) ----
   Réglages de la barre « Format académique » : police des figures (celle du texte Word, ou sans empattement), couleur ou niveaux de gris,
   position de la légende. Appliqué aux figures des rapports académiques, à l'écran, dans Word, le PDF, le ZIP des figures et le code R.
   Niveaux de gris : chaque couleur distincte reçoit un gris, du foncé au clair dans l'ordre d'apparition (sens d'origine gardé) ; au-delà de
   quatre aplats (barres, surfaces), les gris ne se distinguent plus : des hachures s'y ajoutent ; plusieurs courbes reçoivent des pointillés
   différents et plusieurs séries de points des formes différentes. */
const FIG_ACAD = new Set(); // identifiants des figures affichées dans un rapport académique
const FIG_PAT = ['none', 'diag', 'cross', 'dots', 'horiz', 'back', 'vert', 'grid'];
const FIG_DASH = [[], [7, 3], [2, 2.5], [9, 3, 2, 3], [14, 4], [4, 2, 1, 2], [1, 3], [10, 2, 2, 2, 2, 2]];
const FIG_PSTYLE = ['circle', 'triangle', 'rect', 'rectRot', 'crossRot', 'star', 'rectRounded', 'cross'];
function figTheme() { const A = typeof ACAD === 'object' ? ACAD : {}, P = DOCX_PRESETS[A.font] || DOCX_PRESETS.tnr12, fam = (A.figFont || 'word') === 'sans' ? 'Arial' : P.font;
  return { font: fam, serif: fam === 'Times New Roman', family: fam === 'Times New Roman' ? '"Times New Roman", Times, serif' : `${fam}, Arial, Helvetica, sans-serif`,
    gray: A.figCol === 'gris', legend: ['bottom', 'right', 'top'].includes(A.figLeg) ? A.figLeg : 'bottom' }; }
// Toute écriture sur ce canevas prend la police du thème (textes de Chart.js et étiquettes dessinées à la main) : seule la famille change, pas la taille
function figFontFix(ctx, family) { if (!ctx || ctx._figFam === family) return; const d = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'font'); ctx._figFam = family;
  Object.defineProperty(ctx, 'font', { configurable: true, get() { return d.get.call(this); }, set(v) { d.set.call(this, String(v).replace(/^(.*?\d(?:\.\d+)?(?:px|pt|em|rem)(?:\/\S+)?\s+).*$/, '$1' + this._figFam)); } }); }
let _figCtx;
function figRGBA(c) { if (typeof c !== 'string') return null; _figCtx = _figCtx || document.createElement('canvas').getContext('2d');
  _figCtx.fillStyle = '#010203'; _figCtx.fillStyle = c; const v = _figCtx.fillStyle; let m;
  if (v === '#010203' && !/^#010203$/i.test(c.trim())) return null;
  if ((m = v.match(/^#([0-9a-f]{6})$/i))) { const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255, 1]; }
  if ((m = v.match(/rgba?\(([^)]+)\)/))) { const p = m[1].split(',').map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; } return null; }
const figLum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
// Gris attribués à des couleurs distinctes (ordre d'apparition) : de 40 (foncé) à 210 (clair), dans le sens de la palette d'origine
function figGrayPlan(cols) { const n = cols.length, rev = n > 1 && figLum(cols[0]) > figLum(cols[n - 1]);
  return cols.map((c, i) => { const t = n === 1 ? 0 : i / (n - 1); return Math.round(40 + (rev ? 1 - t : t) * 170); }); }
// Motif de hachures (carreau de 8 px, net à toute résolution) sur fond gris ; traits blancs sur gris foncé, noirs sur gris clair
function figHatch(kind, g, a, px) { const s = Math.max(1, px || 1), N = Math.round(8 * s), c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d');
  x.fillStyle = `rgba(${g},${g},${g},${a})`; x.fillRect(0, 0, N, N); x.strokeStyle = x.fillStyle = g < 125 ? '#ffffff' : '#000000'; x.lineWidth = 1.1 * s;
  const L = (x0, y0, x1, y1) => { x.beginPath(); x.moveTo(x0 * s, y0 * s); x.lineTo(x1 * s, y1 * s); x.stroke(); };
  if (kind === 'diag' || kind === 'cross') { L(-1, 9, 9, -1); L(-1, 1, 1, -1); L(7, 9, 9, 7); }
  if (kind === 'back' || kind === 'cross') { L(-1, -1, 9, 9); L(7, -1, 9, 1); L(-1, 7, 1, 9); }
  if (kind === 'horiz' || kind === 'grid') L(0, 4, 8, 4);
  if (kind === 'vert' || kind === 'grid') L(4, 0, 4, 8);
  if (kind === 'dots') { x.beginPath(); x.arc(4 * s, 4 * s, 1.5 * s, 0, 2 * Math.PI); x.fill(); }
  const p = x.createPattern(c, 'repeat'); try { p.setTransform(new DOMMatrix().scale(1 / s)); } catch (e) { } p._fig = kind; p._gray = g; return p; }
const FIG_CK = ['backgroundColor', 'borderColor', 'pointBackgroundColor', 'pointBorderColor', 'hoverBackgroundColor', 'hoverBorderColor'];
function figGrayCfg(cfg, px) { const DS = (cfg.data && cfg.data.datasets) || [], keys = new Map(), fills = new Map();
  const typ = d => d.type || cfg.type, isFill = d => ['bar', 'pie', 'doughnut', 'polarArea'].includes(typ(d)) || (!!d.fill && d.fill !== false);
  const key = c => { const r = figRGBA(c); if (!r || r[3] === 0) return null; const l = figLum(r); return l > 242 || l < 15 ? null : r.slice(0, 3).join(','); };
  const each = (v, f) => Array.isArray(v) ? v.forEach(f) : f(v);
  DS.forEach(d => FIG_CK.forEach(k => each(d[k], c => { const q = key(c); if (!q) return; if (!keys.has(q)) keys.set(q, figRGBA(c)); if (k === 'backgroundColor' && isFill(d)) fills.set(q, 1); })));
  const ks = [...keys.keys()], lv = figGrayPlan(ks.map(q => keys.get(q))), G = new Map(ks.map((q, i) => [q, lv[i]])), fk = [...fills.keys()];
  const pat = new Map(fk.map((q, i) => [q, fk.length > 4 ? FIG_PAT[i % FIG_PAT.length] : 'none']));
  const map = (c, k, d) => { const q = key(c); if (!q) return c; const a = figRGBA(c)[3], g = G.get(q);
    return k === 'backgroundColor' && isFill(d) && pat.get(q) !== 'none' ? figHatch(pat.get(q), g, a, px) : `rgba(${g}, ${g}, ${g}, ${a})`; };
  DS.forEach(d => FIG_CK.forEach(k => { if (d[k] === undefined || typeof d[k] === 'function') return; d[k] = Array.isArray(d[k]) ? d[k].map(c => map(c, k, d)) : map(d[k], k, d); }));
  const lines = DS.filter(d => typ(d) === 'line' && d.showLine !== false); if (lines.length > 1) lines.forEach((d, i) => { if (!d.borderDash) d.borderDash = FIG_DASH[i % FIG_DASH.length]; });
  const pts = DS.filter(d => ['scatter', 'line', 'bubble'].includes(typ(d)) && d.pointRadius !== 0); if (pts.length > 1) pts.forEach((d, i) => { if (!d.pointStyle) d.pointStyle = FIG_PSTYLE[i % FIG_PSTYLE.length]; });
  cfg._figGray = { colours: ks.length, fills: fk.length, hatched: fk.length > 4 ? fk.length - 1 : 0, dashed: lines.length > 1 ? lines.length - 1 : 0 }; return cfg; }
// Configuration Chart.js du thème : légende à la place choisie, police (greffon qui fixe la famille sur le canevas), niveaux de gris
function figThemeCfg(cfg, T, px) { T = T || figTheme(); const o = cfg.options = cfg.options || {}, pl = o.plugins = o.plugins || {}, lg = pl.legend = pl.legend || {};
  if (lg.display !== false) lg.position = T.legend;
  cfg.plugins = (cfg.plugins || []).concat([{ id: 'figTheme', beforeInit: ch => figFontFix(ch.ctx, T.family) }]);
  if (T.gray) figGrayCfg(cfg, px || window.devicePixelRatio || 1); cfg._figTheme = T; return cfg; }
// Dessin sur canevas (carte de chaleur…) : même police, et niveaux de gris par le filtre du canevas
function figThemeCtx(ctx, T) { figFontFix(ctx, T.family); if (T.gray) ctx.filter = 'grayscale(1)'; }
function mkCanvasFig(id, draw, w, h, meta) { FIG[id] = Object.assign({ kind: 'canvas', draw, w, h }, meta || {}); const el = $(id); if (!el) return; const s = window.devicePixelRatio || 1;
  el.width = w * s; el.height = h * s; el.style.width = '100%'; el.style.maxWidth = w + 'px'; const ctx = el.getContext('2d'); ctx.scale(s, s); if (FIG_ACAD.has(id)) figThemeCtx(ctx, figTheme()); draw(ctx, w, h); }
function regSvgFig(id, getSvg, meta) { FIG[id] = Object.assign({ kind: 'svg', getSvg }, meta || {}); }
// Rendu PNG d'une figure du registre à la résolution demandée (300 dpi pour 16 cm de large par défaut)
async function figPNG(id, dpi = 300, widthCm = 16) {
  // Figure non enregistrée (dessin SVG inséré dans la page, comme le diagramme en forêt) : retrouvée par son identifiant
  const f = FIG[id] || (() => { const el = document.getElementById(id), svg = el && (el.tagName.toLowerCase() === 'svg' ? el : el.querySelector('svg')); return svg && svg.viewBox && svg.viewBox.baseVal && svg.viewBox.baseVal.width ? { kind: 'svg', getSvg: () => svg } : null; })(); if (!f) throw new Error('figure ' + id); const cssW = Math.round(widthCm / 2.54 * 96), scale = dpi / 96;
  if (f.kind === 'chart') {
    const live = charts[id], ratio = live && live.canvas && live.canvas.clientWidth ? live.canvas.clientHeight / live.canvas.clientWidth : 0.58, cssH = Math.round(cssW * Math.min(Math.max(ratio, 0.35), 1.2));
    const holder = document.createElement('div'); holder.style.cssText = `position:fixed;left:-20000px;top:0;width:${cssW}px;height:${cssH}px`; document.body.appendChild(holder);
    const cv = document.createElement('canvas'); cv.width = cssW; cv.height = cssH; holder.appendChild(cv);
    const cfg = deepClone(f.cfg); cfg.options = Object.assign({}, cfg.options, { responsive: false, maintainAspectRatio: false, animation: false, devicePixelRatio: scale });
    if (FIG_ACAD.has(id)) figThemeCfg(cfg, figTheme(), scale);
    cfg.plugins = (cfg.plugins || []).concat([whiteBg]); const ch = new Chart(cv, cfg); ch.draw(); const url = cv.toDataURL('image/png'); ch.destroy(); holder.remove();
    return { url, w: cssW, h: cssH };
  }
  if (f.kind === 'canvas') { const k = cssW / f.w, cssH = Math.round(f.h * k), cv = document.createElement('canvas'); cv.width = Math.round(cssW * scale); cv.height = Math.round(cssH * scale);
    const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.scale(scale * k, scale * k); if (FIG_ACAD.has(id)) figThemeCtx(ctx, figTheme()); f.draw(ctx, f.w, f.h); return { url: cv.toDataURL('image/png'), w: cssW, h: cssH }; }
  if (f.kind === 'svg') { const svg = f.getSvg(); if (!svg) throw new Error('svg ' + id); const vb = svg.viewBox.baseVal, cssH = Math.round(cssW * vb.height / vb.width), clone = svg.cloneNode(true);
    clone.setAttribute('width', vb.width); clone.setAttribute('height', vb.height); clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const TH = FIG_ACAD.has(id) ? figTheme() : null; if (TH) [clone, ...clone.querySelectorAll('text, tspan')].forEach(e => { e.style.fontFamily = TH.family; e.removeAttribute('font-family'); });
    const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone));
    const img = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
    const cv = document.createElement('canvas'); cv.width = Math.round(cssW * scale); cv.height = Math.round(cssH * scale); const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); if (TH && TH.gray) ctx.filter = 'grayscale(1)'; ctx.drawImage(img, 0, 0, cv.width, cv.height);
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
// Numéros des tableaux et des figures, dans l'ordre du rapport : continus (premier numéro réglable, rep._t0 et rep._f0) ou,
// en format thèse (rep._byChap), par chapitre : « Tableau 3.2 », et « Tableau A.1 » dans l'annexe A (s._chap, voir p28_academique.js).
// Chaque numéro : { lab: texte affiché, pre: préfixe (« 3. »), k: rang dans le chapitre, reset: numéro de départ du champ SEQ de Word, ou null }
function capNums(rep) { const T = [], F = [], byC = !!rep._byChap, t0 = rep._t0 || 1, f0 = rep._f0 || 1; let kT = t0 - 1, kF = f0 - 1, cT = null, cF = null;
  rep.sections.forEach((s, i) => { const pre = byC ? String(s._chap || i + 1) + '.' : '';
    s.blocks.forEach(b => { if (b.table) { const first = byC ? pre !== cT : !T.length; if (byC && first) kT = 0; cT = pre; kT++; T.push({ lab: pre + kT, pre, k: kT, reset: first ? (byC ? 1 : t0) : null }); }
      if (b.fig) { const first = byC ? pre !== cF : !F.length; if (byC && first) kF = 0; cF = pre; kF++; F.push({ lab: pre + kF, pre, k: kF, reset: first ? (byC ? 1 : f0) : null }); } }); });
  return { T, F }; }
function renderReportHTML(rep) { if (rep.academic && typeof acadRefresh === 'function') acadRefresh(rep); const CN = capNums(rep); let nF = 0, nT = 0; const rid = rep.academic && typeof acadReg === 'function' ? acadReg(rep) : 0;
  const TH = rid ? figTheme() : null; rep.sections.forEach(s => s.blocks.forEach(b => { if (b.fig && b.fig.id) { if (rid) FIG_ACAD.add(b.fig.id); else FIG_ACAD.delete(b.fig.id); } }));
  let h = `<div class="report${TH ? ' acTheme' + (TH.gray ? ' acGray' : '') : ''}"${rid ? ` data-acad="${rid}" style="--figfont:${esc(TH.family)}"` : ''}><h1 class="rt${rid ? ' acRepTitle" contenteditable="true" spellcheck="false" title="' + (LANG === 'fr' ? 'Titre modifiable' : 'Editable title') : ''}">${rep.title}</h1>${rep.subtitle ? '<p class="cap">' + rep.subtitle + '</p>' : ''}${rid && typeof acadBarHTML === 'function' ? acadBarHTML(rep) : ''}`;
  rep.sections.forEach((s, i) => { h += `<h2>${secNum(s, i)}${s.title}</h2>`;
    s.blocks.forEach(b => { if (b.h !== undefined) h += typeof acadHeadHTML === 'function' ? acadHeadHTML(b) : `<h3>${b.num ? b.num + ' ' : ''}${b.h}</h3>`;
      if (b.html) h += b.html; if (b.p) h += `<p>${b.p}</p>`; if (b.ul) h += '<ul>' + b.ul.map(x => '<li>' + x + '</li>').join('') + '</ul>'; if (b.code) h += `<pre class="acCode">${esc(b.code)}</pre>`;
      if (b.table) { const T = b.table, tx = tabTextCols(T), cl = j => tx[j] ? ' class="tx"' : ''; h += `<p class="tcap"><b>${LANG === 'fr' ? 'Tableau' : 'Table'} ${CN.T[nT++].lab}${capSep(rep)}</b> ${T.caption}</p><div class="tw"><table><thead><tr>${T.head.map((x, j) => `<th${cl(j)}>` + x + '</th>').join('')}</tr></thead><tbody>${T.rows.map(r => '<tr>' + r.map((x, j) => `<td${cl(j)}>` + x + '</td>').join('') + '</tr>').join('')}</tbody></table></div>${T.note ? '<p class="cap">' + T.note + '</p>' : ''}`; }
      if (b.fig) { const F = b.fig; if (!F.ref) h += F.html ? F.html : `<div class="chart ${F.cls || ''}"><canvas id="${F.id}"></canvas></div>`; h += `<p class="fcap"><b>Figure ${CN.F[nF++].lab}${capSep(rep)}</b> ${F.caption}</p>`; } }); });
  return h + '</div>'; }
// Colonnes de texte (alignées à gauche à l'écran) : la majorité des cellules renseignées contient des mots (au moins 4 lettres) ; les colonnes de nombres restent à droite
function tabTextCols(T) { const nc = T.head.length; return Array.from({ length: nc }, (_, j) => { const v = T.rows.map(r => stripTags(r[j] === undefined ? '' : String(r[j])).trim()).filter(s => s && s !== '–'); return j > 0 && v.length > 0 && v.filter(s => /[A-Za-zÀ-ÿ]{4,}/.test(s)).length > v.length / 2; }); }
const stripTags = s => String(s).replace(/<sup>(.*?)<\/sup>/g, '^$1').replace(/<sub>(.*?)<\/sub>/g, '$1').replace(/<\/?[a-zA-Z][^<>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
// Texte HTML simple → suites de TextRun : gras, italique, exposant, indice et sauts de ligne conservés ; autres balises retirées
const docxDecode = s => s.replace(/&nbsp;/g, '\u00a0').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&');
function docxRuns(d, html, base = {}) { const out = []; let b = 0, it = 0, sup = 0, sub = 0;
  String(html === undefined || html === null ? '' : html).replace(/<br\s*\/?>/gi, '\n').split(/(<\/?[a-zA-Z][^<>]*>)/).forEach(tok => { if (!tok) return;
    // Une vraie balise : « < » suivi d'une lettre ou de « / », puis « > » ; « < 0,001 » ou « p < 0,001 ; OR > 2 » restent du texte (étape D0)
    if (/^<\/?[a-zA-Z][^<>]*>$/.test(tok)) { const m = tok.match(/^<\s*(\/?)\s*([a-z0-9]+)/i); if (!m) return; const on = m[1] ? -1 : 1, tg = m[2].toLowerCase();
      if (tg === 'b' || tg === 'strong') b = Math.max(0, b + on); else if (tg === 'i' || tg === 'em') it = Math.max(0, it + on); else if (tg === 'sup') sup = Math.max(0, sup + on); else if (tg === 'sub') sub = Math.max(0, sub + on); return; }
    docxDecode(tok).split('\n').forEach((s, k) => { if (!s && !k) return; out.push(new d.TextRun(Object.assign({}, base, { text: s, break: k ? 1 : undefined, bold: base.bold || b > 0 || undefined, italics: base.italics || it > 0 || undefined, superScript: sup > 0 || undefined, subScript: sub > 0 || undefined }))); }); });
  return out; }
// Présélections de mise en page (barre « Format académique ») : police, taille (demi-points) et interligne (240 = simple)
const DOCX_PRESETS = { tnr12: { font: 'Times New Roman', size: 24, line: 360 }, arial11: { font: 'Arial', size: 22, line: 360 }, calibri11: { font: 'Calibri', size: 22, line: 240 } };
// Image d'une figure : PNG 300 dpi (résolution inscrite dans le fichier) ; JPEG 300 dpi seulement si le document dépasse 15 Mo
function jpegWithDpi(dataUrl, dpi) { const b = atob(dataUrl.split(',')[1]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  if (u[2] === 0xFF && u[3] === 0xE0 && String.fromCharCode(u[6], u[7], u[8], u[9]) === 'JFIF') { u[13] = 1; u[14] = dpi >> 8; u[15] = dpi & 255; u[16] = dpi >> 8; u[17] = dpi & 255; } return u; }
async function docxFigure(id, jpeg) { const im = await figPNG(id, 300, 16); if (!jpeg) return { data: pngWithDpi(im.url, 300), w: im.w, h: im.h };
  const img = await new Promise((res, rej) => { const x = new Image(); x.onload = () => res(x); x.onerror = rej; x.src = im.url; }), cv = document.createElement('canvas'); cv.width = img.naturalWidth; cv.height = img.naturalHeight;
  const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0); return { data: jpegWithDpi(cv.toDataURL('image/jpeg', 0.92), 300), w: im.w, h: im.h }; }
// Export Word : styles de Word (Titre 1 à 3, Légende), légendes avec champs SEQ (numéros du rapport), table des matières et listes (champs TOC),
// tableaux Word modifiables en trois filets, figures en image 300 dpi, numéros de page ; produit entièrement dans le navigateur
// Archive ZIP sans entrées « dossier » (word/, word/media/…) : Word n'en a pas besoin et certains validateurs les refusent ;
// les données compressées, les tailles et les CRC sont recopiés tels quels, seules les positions sont recalculées
function zipNoDirs(u) { const dv = new DataView(u.buffer, u.byteOffset, u.byteLength); let e = u.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) return u;
  const n = dv.getUint16(e + 10, true), parts = [], cds = [], td = new TextDecoder(); let p = dv.getUint32(e + 16, true), out = 0;
  for (let i = 0; i < n; i++) { const nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true), cdLen = 46 + nl + xl + cl, name = td.decode(u.subarray(p + 46, p + 46 + nl));
    if (!name.endsWith('/')) { let len = 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true) + dv.getUint32(p + 20, true); if (dv.getUint16(p + 8, true) & 8) len += dv.getUint32(lo + len, true) === 0x08074b50 ? 16 : 12;
      const cd = u.slice(p, p + cdLen); new DataView(cd.buffer).setUint32(42, out, true); parts.push(u.subarray(lo, lo + len)); cds.push(cd); out += len; }
    p += cdLen; }
  const cdSize = cds.reduce((a, c) => a + c.length, 0), res = new Uint8Array(out + cdSize + 22); let q = 0; parts.concat(cds).forEach(x => { res.set(x, q); q += x.length; });
  const ed = new DataView(res.buffer, q); ed.setUint32(0, 0x06054b50, true); ed.setUint16(8, cds.length, true); ed.setUint16(10, cds.length, true); ed.setUint32(12, cdSize, true); ed.setUint32(16, out, true); return res; }
// opts.blob : renvoie le document (Blob) sans le télécharger, pour le joindre à un paquet ZIP
async function exportDocx(rep, fname, status, opts) {
  const say = m => { if (status) { status.className = 'status'; status.textContent = m; } }; if (rep.academic && typeof acadRefresh === 'function') acadRefresh(rep);
  say(LANG === 'fr' ? 'Préparation du document Word…' : 'Preparing the Word document…'); await loadLib('docx');
  const fr = LANG === 'fr', A = typeof ACAD === 'object' ? ACAD : {}, P = DOCX_PRESETS[A.font] || DOCX_PRESETS.tnr12, withToc = !!rep.academic && A.toc !== '0';
  const build = async jpeg => { const d = window.docx, TW = 9070, TWL = 14002, LT = fr ? 'Tableau' : 'Table', LF = 'Figure', sep = capSep(rep) + ' ', upd = fr ? 'Clic droit, puis « Mettre à jour les champs »' : 'Right-click, then "Update Field"';
    const para = (h, o = {}) => new d.Paragraph(Object.assign({ children: docxRuns(d, h, o.run || {}), alignment: d.AlignmentType.JUSTIFIED }, o.p || {}));
    // Légende : « Tableau » + préfixe du chapitre en format thèse (« 3. ») + champ SEQ (repart à c.reset au premier tableau du chapitre ou du rapport)
    const caption = (label, c, html) => new d.Paragraph({ style: 'Caption', keepNext: label === LT, children: [new d.TextRun({ text: label + ' ' + c.pre, bold: true }), new d.SimpleField(`SEQ ${label} \\* ARABIC${c.reset !== null ? ` \\r ${c.reset}` : ''}`, String(c.k)), new d.TextRun({ text: sep, bold: true })].concat(docxRuns(d, html)) });
    // Sections Word : portrait, sauf pour les tableaux larges (8 colonnes ou plus, ou trop larges pour la page même en 9 points), placés dans une section en paysage
    const segs = [{ land: false, kids: [] }]; let kids = segs[0].kids; const orient = land => { if (segs[segs.length - 1].land !== land) segs.push({ land, kids: [] }); kids = segs[segs.length - 1].kids; };
    kids.push(new d.Paragraph({ heading: d.HeadingLevel.TITLE, alignment: d.AlignmentType.CENTER, children: docxRuns(d, rep.title) }));
    if (rep.subtitle) kids.push(new d.Paragraph({ alignment: d.AlignmentType.CENTER, spacing: { after: 240 }, children: docxRuns(d, rep.subtitle, { italics: true, size: P.size - 4 }) }));
    const CN = capNums(rep); let nT = 0, nF = 0; const hasT = CN.T.length > 0, hasF = CN.F.length > 0;
    if (withToc) { const tocP = (title, instr) => [new d.Paragraph({ spacing: { before: 240, after: 120 }, children: [new d.TextRun({ text: title, bold: true, size: P.size + 4, color: '1F4E79' })] }), new d.Paragraph({ children: [new d.SimpleField(instr, upd)] })];
      kids.push(...tocP(fr ? 'Table des matières' : 'Contents', 'TOC \\o "1-3" \\h \\z \\u')); if (hasT) kids.push(...tocP(fr ? 'Liste des tableaux' : 'List of tables', `TOC \\h \\z \\c "${LT}"`)); if (hasF) kids.push(...tocP(fr ? 'Liste des figures' : 'List of figures', `TOC \\h \\z \\c "${LF}"`));
      kids.push(new d.Paragraph({ children: [new d.PageBreak()] })); }
    const none = { style: d.BorderStyle.NONE, size: 0, color: 'FFFFFF' }, rule = { style: d.BorderStyle.SINGLE, size: 8, color: '000000' }, thin = { style: d.BorderStyle.SINGLE, size: 4, color: '000000' };
    for (const [i, s] of rep.sections.entries()) { const isRef = /^(références|references|bibliographie)/i.test(stripTags(s.title));
      orient(false); kids.push(new d.Paragraph({ heading: d.HeadingLevel.HEADING_1, pageBreakBefore: !!(rep._byChap && s.role === 'annex') || undefined, children: docxRuns(d, `${secNum(s, i)}${s.title}`) }));
      for (const b of s.blocks) {
        if (!b.table) orient(false);
        if (b.h !== undefined) kids.push(new d.Paragraph({ heading: b.level === 3 ? d.HeadingLevel.HEADING_3 : d.HeadingLevel.HEADING_2, children: docxRuns(d, `${b.num ? b.num + ' ' : ''}${b.h}`) }));
        if (b.p) kids.push(para(b.p));
        if (b.ul) b.ul.forEach(x => kids.push(isRef ? new d.Paragraph({ children: docxRuns(d, x), indent: { left: 567, hanging: 567 }, spacing: { after: 80 } }) : new d.Paragraph({ children: docxRuns(d, x), bullet: { level: 0 }, spacing: { after: 60 } })));
        // Étape D1 : code R (annexe), police à chasse fixe, une ligne de code par paragraphe, sans retrait
        if (b.code) String(b.code).split('\n').forEach((x, k, A) => kids.push(new d.Paragraph({ children: [new d.TextRun({ text: x.replace(/\t/g, '  ') || ' ', font: 'Consolas', size: 16 })], spacing: { before: 0, after: k === A.length - 1 ? 160 : 0, line: 240, lineRule: 'auto' }, indent: { left: 0, firstLine: 0 } })));
        if (b.table) { const cn = CN.T[nT++], T = b.table, nc = T.head.length, txtLen = c => Math.min(60, Math.max(4, ...[T.head[c]].concat(T.rows.map(r => r[c])).map(x => stripTags(x === undefined ? '' : x).length)));
          // Largeur des colonnes : proportionnelle au contenu, mais au moins le mot le plus long (en-tête compris) ; reste réparti à proportion
          const word = c => Math.max(3, ...[T.head[c]].concat(T.rows.map(r => r[c])).map(x => Math.max(0, ...stripTags(x === undefined ? '' : x).split(/[\s\u00a0]+/).map(w => w.length)))), need = (cw1, tw) => Array.from({ length: nc }, (_, c) => Math.min(tw / 2, word(c) * cw1 + 160)).reduce((a, v) => a + v, 0);
          // Paysage : 8 colonnes ou plus, ou largeur minimale en 9 points (18 demi-points) supérieure à la largeur utile du portrait
          const land = nc >= 8 || need(Math.round(18 * 5.6), TW) > TW, TWx = land ? TWL : TW; orient(land);
          const chw0 = Math.round((P.size - 4) * 5.6), wide = need(chw0, TWx) > TWx, chw = wide ? Math.round((P.size - 6) * 5.6) : chw0, tsz = wide ? P.size - 6 : undefined;
          const L = Array.from({ length: nc }, (_, c) => txtLen(c)), mins = Array.from({ length: nc }, (_, c) => Math.min(TWx / 2, word(c) * chw + 160)), msum = mins.reduce((a, v) => a + v, 0);
          let cw; if (msum >= TWx) cw = mins.map(v => Math.floor(TWx * v / msum)); else { const extra = TWx - msum, sum = L.reduce((a, v) => a + v, 0); cw = mins.map((v, c) => Math.floor(v + extra * L[c] / sum)); } cw[0] += TWx - cw.reduce((a, v) => a + v, 0);
          kids.push(caption(LT, cn, T.caption)); const txc = tabTextCols(T);
          const cell = (x, c, hdr, last) => { const t = x === undefined ? '' : String(x), plain = stripTags(t), center = c > 0 && !txc[c] && plain.length <= 25;
            return new d.TableCell({ width: { size: cw[c], type: d.WidthType.DXA }, borders: { top: hdr ? rule : none, bottom: hdr ? thin : last ? rule : none, left: none, right: none }, margins: { top: 30, bottom: 30, left: 70, right: 70 },
              children: [new d.Paragraph({ style: 'TableText', alignment: center ? d.AlignmentType.CENTER : d.AlignmentType.LEFT, indent: /^(&nbsp;)+/.test(t) ? { left: 200 } : undefined, children: docxRuns(d, t.replace(/^(&nbsp;)+/, ''), { bold: hdr || undefined, size: tsz }) })] }); };
          kids.push(new d.Table({ width: { size: TWx, type: d.WidthType.DXA }, columnWidths: cw, rows: [new d.TableRow({ tableHeader: true, cantSplit: true, children: T.head.map((x, c) => cell(x, c, true)) })].concat(T.rows.map((r, ri) => new d.TableRow({ cantSplit: true, children: Array.from({ length: nc }, (_, c) => cell(r[c], c, false, ri === T.rows.length - 1)) }))) }));
          kids.push(T.note ? new d.Paragraph({ style: 'TableNote', children: docxRuns(d, T.note) }) : new d.Paragraph({ spacing: { after: 120 }, children: [] })); }
        if (b.fig) { const cn = CN.F[nF++]; say('Figure ' + cn.lab + '…');
          try { const im = await docxFigure(b.fig.id, jpeg); kids.push(new d.Paragraph({ alignment: d.AlignmentType.CENTER, keepNext: true, spacing: { before: 120, after: 0 }, children: [new d.ImageRun({ data: im.data, transformation: { width: im.w, height: im.h } })] })); }
          catch (e) { kids.push(para(`[${LF} ${cn.lab} : ${e.message}]`)); }
          kids.push(caption(LF, cn, b.fig.caption)); } } }
    orient(false); kids.push(new d.Paragraph({ spacing: { before: 360 }, children: docxRuns(d, `${fr ? 'Rapport produit avec' : 'Report produced with'} PaluAlerte ${CONFIG.version} (${CONFIG.auteur}, ${CONFIG.institution}), ${new Date().toLocaleDateString(fr ? 'fr-FR' : 'en-GB')}. ${fr ? 'Les interprétations automatiques sont à relire et à adapter par l\'auteur.' : 'Automatic interpretations must be reviewed and adapted by the author.'}`, { italics: true, size: P.size - 4, color: '555555' }) }));
    const H = (sz, it) => ({ run: { font: P.font, size: sz, bold: true, italics: it || undefined, color: '1F4E79' }, paragraph: { spacing: { before: 240, after: 120, line: 240, lineRule: 'auto' }, keepNext: true, keepLines: true } });
    const doc = new d.Document({ creator: CONFIG.auteur, title: stripTags(rep.title), features: { updateFields: true },
      styles: { default: { document: { run: { font: P.font, size: P.size, language: { value: fr ? 'fr-FR' : 'en-GB' } }, paragraph: { spacing: { line: P.line, lineRule: 'auto', after: 120 } } }, title: { run: { font: P.font, size: P.size + 8, bold: true }, paragraph: { spacing: { after: 120 } } }, heading1: H(P.size + 4), heading2: H(P.size + 2), heading3: H(P.size, true) },
        paragraphStyles: [{ id: 'Caption', name: 'caption', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: P.font, size: P.size - 2 }, paragraph: { spacing: { before: 120, after: 160, line: 240, lineRule: 'auto' } } },
          { id: 'TableText', name: 'Table Text', basedOn: 'Normal', quickFormat: true, run: { font: P.font, size: P.size - 4 }, paragraph: { spacing: { before: 0, after: 0, line: 240, lineRule: 'auto' } } },
          { id: 'TableNote', name: 'Table Note', basedOn: 'Normal', quickFormat: true, run: { font: P.font, size: P.size - 4, italics: true }, paragraph: { spacing: { before: 60, after: 200, line: 240, lineRule: 'auto' }, alignment: d.AlignmentType.JUSTIFIED } }] },
      // A4 portrait, ou paysage (docx inverse largeur et hauteur quand l'orientation est « paysage ») ; numéros de page continus d'une section à l'autre
      sections: segs.map(sg => ({ properties: { page: { size: Object.assign({ width: 11906, height: 16838 }, sg.land ? { orientation: d.PageOrientation.LANDSCAPE } : {}), margin: { top: 1418, bottom: 1418, left: 1418, right: 1418 } } },
        footers: { default: new d.Footer({ children: [new d.Paragraph({ alignment: d.AlignmentType.CENTER, children: [new d.TextRun({ children: [d.PageNumber.CURRENT], size: P.size - 4 })] })] }) }, children: sg.kids })) });
    const raw = new Uint8Array(await (await d.Packer.toBlob(doc)).arrayBuffer()); return new Blob([zipNoDirs(raw)], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }); };
  let blob = await build(false), jpg = false; const LIM = 15 * 1048576;
  if (blob.size > LIM) { say(fr ? 'Document de plus de 15 Mo : compression des figures…' : 'Document over 15 MB: compressing figures…'); blob = await build(true); jpg = true; }
  rep._docxSize = blob.size; if (opts && opts.blob) return blob; saveBlob(fname + '.docx', blob); const mo = fmt(blob.size / 1048576, 1);
  say(fr ? `Document Word téléchargé (${mo} Mo${jpg ? ', figures compressées en JPEG 300 dpi' : ''}).` : `Word document downloaded (${mo} MB${jpg ? ', figures compressed as JPEG 300 dpi' : ''}).`); }
async function exportFigsZip(rep, fname, status) { const say = m => { if (status) { status.className = 'status'; status.textContent = m; } };
  if (rep.academic && typeof acadRefresh === 'function') acadRefresh(rep); await loadLib('jszip'); const z = new JSZip(), CN = capNums(rep), fn = c => c.lab.split('.').map(x => /^\d+$/.test(x) ? x.padStart(2, '0') : x).join('-'); let nf = 0, nt = 0;
  for (const s of rep.sections) for (const b of s.blocks) if (b.fig) { const c = CN.F[nf++]; say('Figure ' + c.lab + '…'); try { const im = await figPNG(b.fig.id, 300, 16); z.file(`Figure_${fn(c)}_${norm(stripTags(b.fig.caption)).slice(0, 40)}.png`, pngWithDpi(im.url, 300)); } catch (e) { } }
  for (const s of rep.sections) for (const b of s.blocks) if (b.table) { const c = CN.T[nt++]; z.file(`Tableau_${fn(c)}.csv`, '﻿' + [b.table.head].concat(b.table.rows).map(r => r.map(c => '"' + stripTags(c).replace(/"/g, '""') + '"').join(';')).join('\n')); }
  if (rep.srcFile && typeof carnetOf === 'function' && carnetOf(rep.srcFile).entries.length) z.file('carnet_decisions.txt', '\ufeff' + carnetText(rep.srcFile));
  saveBlob(fname + '_figures_300dpi.zip', await z.generateAsync({ type: 'blob' })); say((LANG === 'fr' ? `${nf} figures (300 dpi) et ${nt} tableaux téléchargés.` : `${nf} figures (300 dpi) and ${nt} tables downloaded.`)); }
function printReport(containerId) { document.body.classList.add('print-report'); document.querySelectorAll('.print-target').forEach(e => e.classList.remove('print-target')); $(containerId).classList.add('print-target');
  const done = () => { document.body.classList.remove('print-report'); window.removeEventListener('afterprint', done); }; window.addEventListener('afterprint', done); setTimeout(() => window.print(), 100); }
function exportBar(prefix, rep, fname, containerId) {
  const h = `<div class="row noprint exportbar"><b>${LANG === 'fr' ? 'Exporter :' : 'Export:'}</b>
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
