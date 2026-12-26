// PaluAlerte 4.1 : Worker Cloudflare
// 1) sert l'application : page principale (avec Chart.js), puis bibliothèques différées sur /lib/ (docx, JSZip, SheetJS, PptxGenJS),
//    copies intactes des paquets npm, téléchargées en arrière-plan par le service hors ligne (étape E1b) ;
// 2) relaie, avec un cache de 24 heures, des sources ouvertes de données réelles :
//    NASA POWER (climat par satellite), Our World in Data (estimations OMS du paludisme),
//    API de l'EDS / DHS Program (enquêtes démographiques et de santé), Banque mondiale.
// Seules ces adresses peuvent être interrogées (liste blanche) : le relais ne sert pas de proxy ouvert.
// 3) héberge un espace auteur (Cloudflare KV) pour publier des séries DHIS2 agrégées.
// Conception : Moriba Maomou, Université de Labé. Code sous licence MIT.

const HTML = __HTML__;
// Bibliothèques différées : adresse /lib/<nom>-<version>.js → texte exact du fichier du paquet npm (empreinte SHA-256 dans THIRD_PARTY.md)
const LIBFILES = __LIBS__;

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, OPTIONS' };
const okNum = (v, lo, hi) => { const x = Number(v); return Number.isFinite(x) && x >= lo && x <= hi; };

function target(url) {
  const p = url.pathname, q = url.searchParams;
  if (p === '/api/power') {
    // climat journalier en un point : pluie corrigée, température, humidité
    const lat = q.get('lat'), lon = q.get('lon'), start = q.get('start') || '', end = q.get('end') || '';
    if (!okNum(lat, -90, 90) || !okNum(lon, -180, 180) || !/^\d{8}$/.test(start) || !/^\d{8}$/.test(end)) return null;
    return `https://power.larc.nasa.gov/api/temporal/daily/point?parameters=PRECTOTCORR,T2M,T2M_MIN,T2M_MAX,RH2M&community=AG&longitude=${lon}&latitude=${lat}&start=${start}&end=${end}&format=JSON`;
  }
  if (p === '/api/powerm') {
    // climat mensuel en un point (moyennes mensuelles), années entières
    const lat = q.get('lat'), lon = q.get('lon'), start = q.get('start') || '', end = q.get('end') || '';
    if (!okNum(lat, -90, 90) || !okNum(lon, -180, 180) || !/^\d{4}$/.test(start) || !/^\d{4}$/.test(end)) return null;
    return `https://power.larc.nasa.gov/api/temporal/monthly/point?parameters=PRECTOTCORR,T2M,T2M_MIN,T2M_MAX,RH2M&community=AG&longitude=${lon}&latitude=${lat}&start=${start}&end=${end}&format=JSON`;
  }
  if (p === '/api/powerc') {
    // climatologie en un point (moyennes mensuelles de long terme)
    const lat = q.get('lat'), lon = q.get('lon');
    if (!okNum(lat, -90, 90) || !okNum(lon, -180, 180)) return null;
    return `https://power.larc.nasa.gov/api/temporal/climatology/point?parameters=PRECTOTCORR,T2M&community=AG&longitude=${lon}&latitude=${lat}&format=JSON`;
  }
  if (p === '/api/gb') {
    // contours administratifs geoBoundaries (gbOpen) : métadonnées, puis GeoJSON simplifié
    const iso = (q.get('iso') || '').toUpperCase(), adm = (q.get('adm') || 'ADM1').toUpperCase();
    if (!/^[A-Z]{3}$/.test(iso) || !/^ADM[0-3]$/.test(adm)) return null;
    return `https://www.geoboundaries.org/api/current/gbOpen/${iso}/${adm}/`;
  }
  if (p === '/api/owid') {
    const s = q.get('slug') || '';
    if (!/^[a-z0-9-]{3,80}$/.test(s)) return null;
    return `https://ourworldindata.org/grapher/${s}.csv?v=1&csvType=full&useColumnShortNames=false`;
  }
  if (p === '/api/dhs') {
    // endpoints publics de l'API DHS : data, indicators, surveys
    const ep = q.get('ep') || 'data';
    if (!['data', 'indicators', 'surveys', 'countries'].includes(ep)) return null;
    const allowed = ['countryIds', 'indicatorIds', 'surveyIds', 'breakdown', 'perpage', 'page', 'returnFields', 'lang', 'surveyYearStart', 'tagIds'];
    const out = new URLSearchParams();
    for (const k of allowed) if (q.get(k)) out.set(k, q.get(k));
    out.set('f', 'json');
    return `https://api.dhsprogram.com/rest/dhs/${ep}?${out.toString()}`;
  }
  if (p === '/api/wb') {
    const c = q.get('country') || '', ind = q.get('ind') || '';
    if (!/^[A-Za-z;]{2,200}$/.test(c) || !/^[A-Z0-9._]{3,40}$/.test(ind)) return null;
    return `https://api.worldbank.org/v2/country/${c}/indicator/${ind}?format=json&per_page=20000`;
  }
  return null;
}

/* Copie de secours côté serveur (KV) : chaque réponse réussie de certaines sources est conservée ;
   si la source tombe en panne, la dernière copie est servie, avec sa date. */
const SNAP = ['/api/owid', '/api/dhs', '/api/gb', '/api/powerm', '/api/powerc'];
async function snapKey(t) { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return 'snap:' + [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join(''); }
async function snapGet(env, t) { if (!env || !env.DATA) return null; try { const r = await env.DATA.getWithMetadata(await snapKey(t), { type: 'arrayBuffer' }); return r && r.value ? r : null; } catch (e) { return null; } }
function fromSnap(s, t) { return new Response(s.value, { status: 200, headers: { 'content-type': (s.metadata && s.metadata.ct) || 'application/json', 'x-source': t, 'x-recupere-le': (s.metadata && s.metadata.date) || '', 'x-copie-serveur': '1', 'access-control-expose-headers': 'x-source, x-recupere-le, x-copie-serveur', ...CORS } }); }

/* Espace auteur : jeux de données publiés par l'auteur (Cloudflare KV, liaison DATA ; clé secrète ADMIN_KEY) */
const MICRO = /(^|[;,\t"])(caseid|hhid|v001|v005|hv001|hv005|midx|b16)([;,\t"]|$)/i;
async function dataSpace(request, url, env) {
  const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...CORS } });
  if (!env || !env.DATA) return J({ erreur: 'espace auteur non configuré (liaison KV DATA absente)' }, 503);
  const op = url.pathname.slice(10), name = (url.searchParams.get('name') || '').toLowerCase();
  if (op === 'list') { const l = await env.DATA.list({ prefix: 'ds:' }); return J(l.keys.map(k => ({ name: k.name.slice(3), ...(k.metadata || {}) }))); }
  if (op === 'get') { if (!/^[a-z0-9_-]{2,60}$/.test(name)) return J({ erreur: 'nom invalide' }, 400); const v = await env.DATA.get('ds:' + name); return v === null ? J({ erreur: 'introuvable' }, 404) : new Response(v, { headers: { 'content-type': 'text/csv; charset=utf-8', 'cache-control': 'no-store', ...CORS } }); }
  // Questionnaires d'évaluation (anonymes) : dépôt libre, lecture réservée à l'auteur
  if (op === 'eval') { if (request.method !== 'POST') return J({ erreur: 'méthode' }, 405); const b = await request.text(); if (b.length > 8000) return J({ erreur: 'trop long' }, 413);
    let o; try { o = JSON.parse(b); } catch (e) { return J({ erreur: 'format' }, 400); } if (!o || typeof o !== 'object' || !Array.isArray(o.sus || []) ) return J({ erreur: 'format' }, 400);
    o.date = new Date().toISOString(); o.pays = (request.cf && request.cf.country) || ''; await env.DATA.put('ev:' + Date.now() + ':' + Math.random().toString(36).slice(2, 8), JSON.stringify(o)); return J({ ok: true }); }
  if (op === 'evals') { if (!env.ADMIN_KEY || request.headers.get('x-admin-key') !== env.ADMIN_KEY) return J({ erreur: 'clé auteur incorrecte' }, 403);
    const out = []; let cur; do { const l = await env.DATA.list({ prefix: 'ev:', cursor: cur }); for (const k of l.keys) { const v = await env.DATA.get(k.name); if (v) out.push(JSON.parse(v)); } cur = l.list_complete ? null : l.cursor; } while (cur && out.length < 2000); return J(out); }
  if (op === 'put' || op === 'del') {
    if (request.method !== 'POST') return J({ erreur: 'méthode' }, 405);
    if (!env.ADMIN_KEY || request.headers.get('x-admin-key') !== env.ADMIN_KEY) return J({ erreur: 'clé auteur incorrecte' }, 403);
    if (!/^[a-z0-9_-]{2,60}$/.test(name)) return J({ erreur: 'nom invalide' }, 400);
    if (op === 'del') { await env.DATA.delete('ds:' + name); return J({ ok: true }); }
    const csv = await request.text(); if (csv.length > 5e6) return J({ erreur: 'fichier trop volumineux (5 Mo au plus)' }, 413);
    if (MICRO.test(csv.slice(0, 2000).split('\n')[0])) return J({ erreur: 'données individuelles d\'enquête (EDS/DHS) détectées : leur diffusion est interdite par les conditions d\'utilisation de DHS ; analysez-les localement dans « Analyse et rapport »' }, 422);
    const g = k => (url.searchParams.get(k) || '').slice(0, 160);
    const meta = { title: g('title'), type: g('type'), source: g('source'), desc: g('desc'), updated: new Date().toISOString(), size: csv.length };
    // versions conservées : l'ancienne série est archivée avant d'être remplacée, jamais écrasée silencieusement
    const old = await env.DATA.getWithMetadata('ds:' + name);
    if (old && old.value !== null) { const om = old.metadata || {}; meta.version = (om.version || 1) + 1; await env.DATA.put('dsh:' + name + ':' + (om.updated || new Date(0).toISOString()), old.value, { metadata: { ...om, archived: meta.updated } }); } else meta.version = 1;
    await env.DATA.put('ds:' + name, csv, { metadata: meta }); return J({ ok: true, ...meta });
  }
  return J({ erreur: 'opération inconnue' }, 404);
}

// Mode hors ligne : réseau d'abord pour la page et les données publiques en lecture (copie locale si le réseau manque) ;
// bibliothèques différées (/lib/) : copie locale d'abord, téléchargées en arrière-plan dès l'installation, puis à chaque ouverture s'il en manque
const SW_JS = `const C = 'palualerte-v4', LIBS = ${JSON.stringify(Object.keys(LIBFILES))};
const precache = () => caches.open(C).then(c => Promise.all(LIBS.map(p => c.match(p).then(m => m || fetch(p).then(r => { if (r.ok) return c.put(p, r); }).catch(() => { })))));
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(precache()); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'libs') e.waitUntil(precache()); });
self.addEventListener('fetch', e => { const r = e.request; if (r.method !== 'GET') return; const u = new URL(r.url);
  if (u.origin === location.origin && LIBS.includes(u.pathname)) { e.respondWith(caches.match(u.pathname).then(m => m || fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(u.pathname, cp)); } return res; }))); return; }
  const ok = r.mode === 'navigate' || (u.origin === location.origin && u.pathname.startsWith('/api/'));
  if (!ok) return;
  e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); } return res; }).catch(() => caches.match(r).then(m => m || (r.mode === 'navigate' ? caches.match('/')
    : new Response('{"erreur":"hors ligne"}', { status: 503, headers: { 'content-type': 'application/json; charset=utf-8', 'x-hors-ligne': '1' } })))));
});`;
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { headers: { ...CORS, 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'x-admin-key, content-type' } });
    if (url.pathname.startsWith('/api/')) {
      if (url.pathname === '/api/ping') return new Response(JSON.stringify({ ok: true, date: new Date().toISOString() }), { headers: { 'content-type': 'application/json', ...CORS } });
      if (url.pathname.startsWith('/api/data/')) return dataSpace(request, url, env);
      const t = target(url);
      if (!t) return new Response(JSON.stringify({ erreur: 'requête non autorisée' }), { status: 400, headers: { 'content-type': 'application/json', ...CORS } });
      const cache = caches.default, key = new Request(t);
      let r = await cache.match(key);
      if (!r) {
        let up;
        const snapOK = SNAP.includes(url.pathname);
        try { up = await fetch(t, { headers: { 'user-agent': 'PaluAlerte/4.1 (Universite de Labe)' } }); }
        catch (e) { const s = snapOK && await snapGet(env, t); if (s) return fromSnap(s, t); return new Response(JSON.stringify({ erreur: 'source injoignable', detail: String(e) }), { status: 502, headers: { 'content-type': 'application/json', ...CORS } }); }
        if (!up.ok) { const s = snapOK && await snapGet(env, t); if (s) return fromSnap(s, t); }
        if (!up.ok) return new Response(JSON.stringify({ erreur: 'la source a répondu ' + up.status }), { status: 502, headers: { 'content-type': 'application/json', ...CORS } });
        let body = await up.arrayBuffer();
        if (url.pathname === '/api/gb') { // deuxième étape : le fichier GeoJSON simplifié (stocké en Git LFS)
          let meta; try { meta = JSON.parse(new TextDecoder().decode(body)); } catch (e) { meta = null; }
          let g = meta && (meta.simplifiedGeometryGeoJSON || meta.gjDownloadURL); if (!g) return new Response(JSON.stringify({ erreur: 'contours introuvables' }), { status: 404, headers: { 'content-type': 'application/json', ...CORS } });
          g = g.replace('https://github.com/wmgeolab/geoBoundaries/raw/', 'https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/');
          const r2 = await fetch(g); if (!r2.ok) return new Response(JSON.stringify({ erreur: 'contours : ' + r2.status }), { status: 502, headers: { 'content-type': 'application/json', ...CORS } });
          body = await r2.arrayBuffer();
        }
        r = new Response(body, { headers: { 'content-type': up.headers.get('content-type') || 'text/plain', 'cache-control': 'public, max-age=86400', 'x-source': t, 'x-recupere-le': new Date().toISOString() } });
        ctx.waitUntil(cache.put(key, r.clone()));
        if (SNAP.includes(url.pathname) && env && env.DATA && body.byteLength < 2e7) ctx.waitUntil((async () => { try { await env.DATA.put(await snapKey(t), body, { metadata: { date: new Date().toISOString(), ct: r.headers.get('content-type') } }); } catch (e) { } })());
      }
      const h = new Headers(r.headers); for (const k in CORS) h.set(k, CORS[k]);
      return new Response(r.body, { status: r.status, headers: h });
    }
    if (LIBFILES[url.pathname]) return new Response(LIBFILES[url.pathname], { headers: { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': 'public, max-age=31536000, immutable' } });
    if (url.pathname === '/sw.js') return new Response(SW_JS, { headers: { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': 'no-cache' } });
    // Adresse de fichier inconnue (icône /favicon.ico demandée d'office par les navigateurs, /robots.txt…) : réponse vide, et non la page (670 Ko)
    if (/\.[a-z0-9]{1,5}$/i.test(url.pathname) && url.pathname !== '/index.html') return new Response(null, { status: 404, headers: { 'cache-control': 'public, max-age=86400' } });
    return new Response(HTML, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' } });
  }
};
