/* ===================== Données réelles : accès par le relais du Worker ===================== */
const API = (window.PALU_API !== undefined) ? window.PALU_API : (location.protocol.startsWith('http') ? '' : null);
const SRC = {}; // état des sources : { cle: { ok, date, url, err, label } }
const SRC_LABEL_EN = { power: 'NASA POWER (satellite climate)', owid: 'WHO malaria estimates (via Our World in Data)', dhs: 'Demographic and Health Surveys (DHS Program API)' };
const SRC_LABEL = { power: 'NASA POWER (climat par satellite)', owid: 'OMS, estimations du paludisme (via Our World in Data)', dhs: 'Enquêtes démographiques et de santé (API DHS Program)' };
// Contrôle automatique du format des sources : si une source change de structure, l'utilisateur est prévenu
const SCHEMA_ERR = {};
function schemaCheck(kind, d, params) { let bad = null;
  try { if (['power', 'powerm', 'powerc'].includes(kind)) { const P = d.properties && d.properties.parameter; if (!P || !P.PRECTOTCORR || !P.T2M) bad = 'paramètres PRECTOTCORR ou T2M absents'; }
    else if (kind === 'dhs') { if (!Array.isArray(d.Data)) bad = 'champ Data absent'; else if (d.Data.length && params.ep === 'data' && !('Value' in d.Data[0] && 'SurveyId' in d.Data[0])) bad = 'champs Value ou SurveyId absents'; }
    else if (kind === 'gb') { if (!Array.isArray(d.features)) bad = 'pas de FeatureCollection'; }
    else if (kind === 'owid') { const h = String(d).split('\n')[0].toLowerCase(); if (!/year/.test(h) || !/code/.test(h)) bad = 'colonnes Code ou Year absentes'; } } catch (e) { bad = e.message; }
  if (bad) { SCHEMA_ERR[kind] = bad; const b = $('schemaBanner'); if (b) { b.hidden = false; b.textContent = L(`Attention : la source « ${kind} » a changé de format (${bad}). Certains résultats peuvent manquer. Lancez le Diagnostic des sources et transmettez le compte rendu.`, `Warning: source "${kind}" changed format (${bad}). Run the source diagnostic.`); } } }
async function getLive(kind, params, asText) {
  if (API === null) throw new Error(LANG === 'fr' ? 'Page ouverte hors ligne : les données réelles nécessitent la version publiée.' : 'Page opened offline: real data need the published version.');
  const url = `${API}/api/${kind}?` + new URLSearchParams(params).toString(), ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 60000);
  try { let r; try { r = await fetch(url, { signal: ctl.signal }); } catch (e) { if (e.name !== 'AbortError') throw liveOff(); throw e; } clearTimeout(tm);
    if (r.headers.get('x-hors-ligne') === '1') throw liveOff();
    if (!r.ok) { let m = r.status; try { m = (await r.json()).erreur || m; } catch (e) { } throw new Error(String(m)); }
    const out = asText ? await r.text() : await r.json(); schemaCheck(kind, out, params); const sk = ['powerm', 'powerc'].includes(kind) ? 'power' : kind; SRC[sk] = { ok: true, stale: r.headers.get('x-copie-serveur') === '1', date: r.headers.get('x-recupere-le') || new Date().toISOString(), url: r.headers.get('x-source') || url }; renderSrcStatus(); return out;
  } catch (e) { clearTimeout(tm); if (kind === 'powerm' || kind === 'powerc') throw e; SRC[kind] = { ok: false, err: e.name === 'AbortError' ? 'délai dépassé' : e.message }; renderSrcStatus(); throw e; }
}
// Hors ligne, donnée jamais consultée en ligne sur cet appareil (le service hors ligne garde une copie de celles déjà vues) : message clair (étape E1c)
function liveOff() { return new Error(LANG === 'fr' ? 'Données en direct indisponibles hors ligne : elles n\'ont pas encore été consultées en ligne sur cet appareil. Reconnectez-vous puis rechargez la page ; en attendant, l\'analyse de vos propres fichiers et les exports fonctionnent.' : 'Live data unavailable offline: they have not been viewed online on this device yet. Reconnect and reload the page; meanwhile, analysing your own files and exports still work.'); }
function renderSrcStatus() { const el = $('srcStatus'); if (!el) return;
  el.innerHTML = Object.keys(SRC_LABEL).map(k => { const s = SRC[k]; const st = !s ? (LANG === 'fr' ? 'en attente' : 'pending') : s.stale ? (LANG === 'fr' ? 'source injoignable, copie de secours du ' : 'source unreachable, backup copy of ') + new Date(s.date).toLocaleDateString(LANG === 'fr' ? 'fr-FR' : 'en-GB') : s.ok ? (LANG === 'fr' ? 'connectée, données du ' : 'connected, data as of ') + new Date(s.date).toLocaleDateString(LANG === 'fr' ? 'fr-FR' : 'en-GB') : (LANG === 'fr' ? 'indisponible : ' : 'unavailable: ') + s.err;
    return `<div><i class="dot ${!s ? '' : s.stale ? 'old' : s.ok ? 'ok' : 'ko'}"></i>${(LANG === 'fr' ? SRC_LABEL : SRC_LABEL_EN)[k]} : ${st}</div>`; }).join(''); }

/* --- NASA POWER : journalier -> mensuel --- */
const ymd = d => d.toISOString().slice(0, 10).replace(/-/g, '');
async function powerMonthly(lat, lon, y0 = 2001) {
  const end = new Date(Date.now() - 4 * 864e5); let js;
  try { js = await getLive('power', { lat: lat.toFixed(3), lon: lon.toFixed(3), start: y0 + '0101', end: ymd(end) }); }
  catch (e) { const e2 = new Date(end.getFullYear(), end.getMonth(), 0); js = await getLive('power', { lat: lat.toFixed(3), lon: lon.toFixed(3), start: y0 + '0101', end: ymd(e2) }); }
  const P = js.properties.parameter, days = Object.keys(P.T2M), acc = {};
  days.forEach(d => { const k = d.slice(0, 4) + '-' + d.slice(4, 6); const a = acc[k] || (acc[k] = { r: 0, nr: 0, t: [], tn: [], tx: [], h: [], nd: 0 });
    const g = (p) => { const v = P[p] ? P[p][d] : undefined; return v === undefined || v === -999 || v <= -990 ? NaN : v; };
    const r = g('PRECTOTCORR'); if (Number.isFinite(r)) { a.r += r; a.nr++; } [['T2M', 't'], ['T2M_MIN', 'tn'], ['T2M_MAX', 'tx'], ['RH2M', 'h']].forEach(([p, k2]) => { const v = g(p); if (Number.isFinite(v)) a[k2].push(v); }); a.nd++; });
  return Object.keys(acc).sort().map(k => { const a = acc[k], y = +k.slice(0, 4), m = +k.slice(5) - 1, dim = new Date(y, m + 1, 0).getDate();
    return { mois: k, y, m, pluie: a.nr >= dim - 1 ? a.r : NaN, temp: a.t.length ? mean(a.t) : NaN, tmin: a.tn.length ? mean(a.tn) : NaN, tmax: a.tx.length ? mean(a.tx) : NaN, hum: a.h.length ? mean(a.h) : NaN, complet: a.nr >= dim - 1 }; });
}
/* --- Our World in Data (données OMS) --- */
const OWID = { inc: 'incidence-of-malaria', cases: 'estimated-number-of-malaria-cases', deaths: 'number-of-deaths-from-malaria-who', mort: 'death-rate-from-malaria' };
// Texte de chaque série gardé pour la session : la carte du haut (incidence) et la section « Charge estimée » ne la demandent qu'une fois
const OWID_TXT = {};
async function owid(slug) { if (!OWID_TXT[slug]) OWID_TXT[slug] = getLive('owid', { slug }, true).catch(e => { delete OWID_TXT[slug]; throw e; });
  const txt = await OWID_TXT[slug], { head, rows } = readTable(txt);
  const ci = head.indexOf('code'), yi = head.indexOf('year'), cand = head.map((h, j) => j).filter(j => j !== ci && j !== yi && j !== head.indexOf('entity') && !/region|continent/.test(head[j]));
  const vj = cand.find(j => !/low|high|upper|lower/.test(head[j])), lj = cand.find(j => /low|lower/.test(head[j])), hj = cand.find(j => /high|upper/.test(head[j]));
  return rows.filter(r => r[ci] && /^[A-Z]{3}$/.test(r[ci])).map(r => ({ iso3: r[ci], y: +r[yi], v: numv(r[vj]), lo: lj !== undefined ? numv(r[lj]) : NaN, hi: hj !== undefined ? numv(r[hj]) : NaN })).filter(o => Number.isFinite(o.v)); }
let REAL = { owid: null, climate: {}, dhs: null };
async function loadOwidAll() { if (REAL.owid) return REAL.owid; const out = {}; const res = await Promise.allSettled(Object.entries(OWID).map(async ([k, s]) => out[k] = await owid(s)));
  if (res.every(r => r.status === 'rejected')) { const c = loadLS('owid'); if (c) { markStale('owid', c.t); return REAL.owid = c.d; } throw res[0].reason; }
  const keep = new Set(Object.values(AFR).map(v => v[0]).concat(Object.keys(AFR_EXTRA))), small = {}; for (const k in out) small[k] = out[k].filter(r => keep.has(r.iso3)); saveLS('owid', small);
  REAL.owid = out; return out; }
function owidToAfrica(o) { const map = {}; const put = (arr, k) => (arr || []).forEach(r => { const key = r.iso3 + '|' + r.y; (map[key] || (map[key] = { iso3: r.iso3, y: r.y, cas_estimes: NaN, deces_estimes: NaN, incidence_1000: NaN, mortalite_100000: NaN }))[k] = r.v; });
  put(o.cases, 'cas_estimes'); put(o.deaths, 'deces_estimes'); put(o.inc, 'incidence_1000'); put(o.mort, 'mortalite_100000');
  return Object.values(map).filter(r => Object.values(AFR).some(v => v[0] === r.iso3) || AFR_EXTRA[r.iso3]); }
async function loadAfricaReal(silent) { const st = $('aStatus');
  try { if (!silent) { st.className = 'status busy'; st.textContent = LANG === 'fr' ? 'Chargement des estimations de l\'OMS…' : 'Loading WHO estimates…'; }
    const recs = owidToAfrica(await loadOwidAll()), years = [...new Set(recs.map(o => o.y))].sort(), avail = IND_A.filter(([k]) => recs.some(o => Number.isFinite(o[k])));
    AF = { recs, years, avail, real: true }; $('aBanner').hidden = true; $('aCsv').value = ''; delete $('aCsv').dataset.demo;
    st.className = 'status'; st.textContent = (LANG === 'fr' ? `Données réelles de l'OMS : ${new Set(recs.map(o => o.iso3)).size} pays, ${years[0]} à ${years[years.length - 1]}.` : `Real WHO data: ${new Set(recs.map(o => o.iso3)).size} countries, ${years[0]} to ${years[years.length - 1]}.`);
    renderAfrique(); } catch (e) { if (!silent) { st.className = 'status err'; st.textContent = e.message; } } }
/* --- API DHS : indicateurs du paludisme par région --- */
const REG_GIN = { Boke: ['Boffa', 'Boke', 'Fria', 'Gaoual', 'Koundara'], Conakry: ['Conakry'], Faranah: ['Dabola', 'Dinguiraye', 'Faranah', 'Kissidougou'], Kankan: ['Kankan', 'Kerouane', 'Kouroussa', 'Mandiana', 'Siguiri'],
  Kindia: ['Coyah', 'Dubreka', 'Forecariah', 'Kindia', 'Telimele'], Labe: ['Koubia', 'Labe', 'Lelouma', 'Mali', 'Tougue'], Mamou: ['Dalaba', 'Mamou', 'Pita'], Nzerekore: ['Beyla', 'Gueckedou', 'Lola', 'Macenta', 'Nzerekore', 'Yomou'] };
const REG_LAB = { Boke: 'Boké', Conakry: 'Conakry', Faranah: 'Faranah', Kankan: 'Kankan', Kindia: 'Kindia', Labe: 'Labé', Mamou: 'Mamou', Nzerekore: "N'Zérékoré" };
const regOfLabel = l => { const k = norm(l); return Object.keys(REG_GIN).find(r => k === norm(r) || k.endsWith(norm(r))); };
const regOfPref = p => Object.keys(REG_GIN).find(r => REG_GIN[r].includes(p));
