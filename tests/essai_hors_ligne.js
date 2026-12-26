// PaluAlerte : bibliothèques, version découpée, données en direct à la demande et mode hors ligne (étapes E1 à E1c), dans Chrome sans fenêtre
// (écran de téléphone, 412 × 820 ; le serveur local répond 503 aux /api/ après 1,5 s, sans appeler les sources de données).
// A. Version servie par le Worker (dist/worker.js appelé en local, sans Cloudflare ; Chrome refuse toute adresse autre que localhost) :
//    page principale (Chart.js compris), puis docx, JSZip, SheetJS et PptxGenJS téléchargés en arrière-plan par le service hors ligne.
//    Contrôles : aucune requête hors de la page ; export lancé avant la fin du téléchargement (avis affiché, export réussi) ; exports ZIP,
//    PowerPoint, Word et lecture d'un fichier Excel ; fichier altéré refusé (empreinte SHA-256) ; serveur arrêté et réseau coupé : page
//    rechargée depuis la copie locale et mêmes exports ; bibliothèque absente hors ligne : message clair.
// B. Fichier unique (dist/index.html, clé USB) ouvert sans serveur : aucune requête, mêmes exports.
// Usage (dans tests/) : node essai_hors_ligne.js [chemin de chrome.exe]  →  « Hors ligne : N contrôles réussis, 0 échec »
const { spawn } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), zlib = require('zlib'), { pathToFileURL } = require('url');
const CHROME = process.argv[2] || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => fs.existsSync(p));
if (!CHROME) { console.log('Chrome introuvable'); process.exit(1); }
const PORT = 9466, WEB = 8797, ORIG = `http://localhost:${WEB}`, sleep = ms => new Promise(r => setTimeout(r, ms));
const SINGLE = 'file:///' + path.resolve(__dirname, '../dist/index.html').replace(/\\/g, '/');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'palu_hl_')), prof = path.join(tmp, 'profil'), DL = path.join(tmp, 'telechargements'); fs.mkdirSync(DL);
let ok = 0, ko = 0; const note = (c, m) => { if (c) ok++; else ko++; console.log((c ? 'RÉUSSI : ' : 'ÉCHEC  : ') + m); };
const ko_ = n => (n / 1024).toFixed(0) + ' Ko';

(async () => {
  // Worker en module ES (copie .mjs), appelé comme le ferait Cloudflare ; les routes /api/ ne sont pas relayées (aucun appel aux sources de données).
  // Réglage des bibliothèques : normal, lent (réponse retardée de 6 s : téléchargement en arrière-plan inachevé) ou altéré (un octet changé)
  const mjs = path.join(tmp, 'worker.mjs'); fs.copyFileSync(path.resolve(__dirname, '../dist/worker.js'), mjs); const worker = (await import(pathToFileURL(mjs).href)).default;
  const served = []; let libMode = 'normal';
  const server = http.createServer(async (req, res) => { served.push({ u: req.url, t: Date.now() });
    if (req.url.startsWith('/api/')) { await sleep(1500); res.writeHead(503, { 'content-type': 'application/json' }); res.end('{"erreur":"essai local"}'); return; }
    if (req.url.startsWith('/lib/') && libMode === 'lent') await sleep(6000);
    const r = await worker.fetch(new Request(ORIG + req.url, { method: req.method }), {}, { waitUntil() { } }); const h = {}; r.headers.forEach((v, k) => { h[k] = v; });
    let b = Buffer.from(await r.arrayBuffer()); if (req.url.startsWith('/lib/jszip') && libMode === 'altéré') { b = Buffer.from(b); b[100] ^= 1; }
    res.writeHead(r.status, h); res.end(b); });
  await new Promise(r => server.listen(WEB, r));
  const proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=412,820', `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`,
    '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost', 'about:blank'], { stdio: 'ignore' });
  let ws; try {
    let tgt; for (let k = 0; k < 50 && !tgt; k++) { await sleep(200); try { tgt = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(t => t.type === 'page'); } catch (e) { } }
    ws = new WebSocket(tgt.webSocketDebuggerUrl); await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    let id = 0; const W = {}, errs = [], reqs = [], fromSW = []; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && W[d.id]) { W[d.id](d); delete W[d.id]; }
      if (d.method === 'Network.requestWillBeSent') reqs.push(d.params.request.url);
      if (d.method === 'Network.responseReceived' && d.params.type === 'Document') fromSW.push(!!d.params.response.fromServiceWorker);
      if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception ? d.params.exceptionDetails.exception.description.split('\n')[0] : d.params.exceptionDetails.text); };
    const send = (method, params) => new Promise(r => { const i = ++id; W[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
    const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, timeout: 300000 }); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception ? r.result.exceptionDetails.exception.description.split('\n')[0] : r.result.exceptionDetails.text); return r.result.result.value; };
    await send('Runtime.enable', {}); await send('Network.enable', {}); await send('Page.enable', {}); await send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: DL });
    const ready = async () => { for (let k = 0; k < 240; k++) { await sleep(250); try { if (await ev("document.readyState === 'complete' && typeof ACAD === 'object' && typeof loadLib === 'function'")) return true; } catch (e) { } } return false; };
    const page = u => (u.startsWith(ORIG) ? u.slice(ORIG.length) : u);
    const outside = (L, base) => L.filter(u => !u.startsWith(base) && !/^(data|blob):/.test(u));
    const libsServed = () => served.filter(s => s.u.startsWith('/lib/'));
    const cached = () => ev("(async () => { const L = Object.values(window.LIB_NET || {}); let n = 0; for (const b of L) if (await caches.match(b.p)) n++; return n; })()");
    // Fichier téléchargé : attendu, archive ZIP (signature « PK »)
    const dl = async (re, ms = 60000) => { for (let k = 0; k < ms / 250; k++) { const f = fs.readdirSync(DL).find(n => re.test(n) && !n.endsWith('.crdownload')); if (f) { await sleep(300); const b = fs.readFileSync(path.join(DL, f)); fs.rmSync(path.join(DL, f)); return b; } await sleep(250); } return null; };
    const PRJRUN = "const wait = ms => new Promise(r => setTimeout(r, ms)); if (!(PRJ && PRJ.res)) { goTab('vProjet'); await wait(500); $('pjEx2').click(); await wait(800); $('pjRun').click(); for (let k = 0; k < 80 && !(PRJ.res && PRJ.rep); k++) await wait(250); await wait(1500); }";
    const exports = async (tag, base) => { reqs.length = 0; const s0 = served.length;
      await ev("rcZip([{ n: 'essai.txt', d: 'PaluAlerte' }], 'essai_e1.zip')"); const z = await dl(/^essai_e1\.zip$/);
      note(z && z.slice(0, 2).toString() === 'PK', `${tag} : export ZIP (JSZip ${await ev('JSZip.version')}) : archive produite`);
      const x = await ev(`(async () => { await loadLib('xlsx'); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['district', 'cas'], ['Labé', 128]]), 'f');
        const arr = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }); return await readAnyFile(new File([arr], 'essai.xlsx')); })()`);
      note(/district;cas\s+Labé;128/.test(x), `${tag} : lecture d'un fichier Excel (SheetJS ${await ev('XLSX.version')}) : ${JSON.stringify(x.trim())}`);
      await ev(`(async () => { ${PRJRUN} await exportPptx('slides'); })()`); const p = await dl(/^communication_.*\.pptx$/);
      note(p && p.slice(0, 2).toString() === 'PK', `${tag} : export PowerPoint (PptxGenJS ${await ev('(new PptxGenJS()).version')}) : présentation produite`);
      note(await ev('JSZip.version') === '3.10.1', `${tag} : JSZip 3.10.1 toujours en place après PptxGenJS (qui embarque JSZip 3.5.0)`);
      const d = await ev(`(async () => { await loadLib('docx'); const doc = new docx.Document({ sections: [{ children: [new docx.Paragraph('PaluAlerte')] }] }); const b = await docx.Packer.toBlob(doc); return String.fromCharCode(...new Uint8Array(await b.arrayBuffer()).slice(0, 2)); })()`);
      note(d === 'PK', `${tag} : export Word (docx) : document produit`);
      const out = outside(reqs, base); note(!out.length, `${tag} : aucune requête hors de la page pendant les exports${out.length ? ' : ' + out.slice(0, 5).join(', ') : ''}`);
      if (base === ORIG) { const loc = served.slice(s0).map(s => s.u); note(!loc.length, `${tag} : aucune requête au serveur pendant les exports (bibliothèques prises dans la copie locale)${loc.length ? ' : ' + loc.slice(0, 5).join(', ') : ''}`); } };

    // A1. Première visite, version découpée ; bibliothèques lentes : le téléchargement en arrière-plan n'est pas fini quand on lance un export
    libMode = 'lent'; await send('Page.navigate', { url: ORIG + '/' }); note(await ready(), 'version découpée : page chargée'); const tLoad = Date.now();
    const doc = await (await fetch(ORIG + '/')).text(), br = zlib.brotliCompressSync(Buffer.from(doc), { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }).length, gz = zlib.gzipSync(Buffer.from(doc)).length;
    console.log(`   Page principale : ${ko_(doc.length)} (${ko_(br)} en brotli, ${ko_(gz)} en gzip) ; bibliothèques différées : ${Object.values(await ev('window.LIB_NET')).map(b => b.p.slice(5) + ' ' + b.ko + ' Ko').join(', ')}`);
    note(!/id="lib-(docx|jszip|xlsx|pptx)"/.test(doc) && /id="lib-chart"/.test(doc), 'version découpée : Chart.js dans la page, docx, JSZip, SheetJS et PptxGenJS hors de la page');
    { const fi = await fetch(ORIG + '/favicon.ico'), fb = (await fi.arrayBuffer()).byteLength, ri = await fetch(ORIG + '/robots.txt'); await ri.arrayBuffer();
      note(fi.status === 404 && fb === 0 && ri.status === 404, `adresse de fichier inconnue (/favicon.ico, /robots.txt) : réponse vide 404 (${fb} octet), et non la page`); }
    note(await ev("typeof Chart === 'function' && Chart.version === '4.4.1'"), `Chart.js ${await ev("typeof Chart === 'function' ? Chart.version : 'absent'")} exécuté à l'affichage`);
    note(await ev("!['docx', 'JSZip', 'XLSX', 'PptxGenJS'].some(g => g in window)"), 'docx, JSZip, SheetJS et PptxGenJS non exécutés à l\'affichage');
    const ext = outside(reqs, ORIG + '/'); note(!ext.length, `aucune requête hors de la page${ext.length ? ' : ' + ext.join(', ') : ''}`);
    const apis = reqs.filter(u => u.startsWith(ORIG + '/api/')); console.log(`   Information : ${apis.length} demande(s) de données en direct au Worker de PaluAlerte (/api/) : ${[...new Set(apis.map(u => page(u).split('?')[0]))].join(', ')}`);
    // E1c : les cartes du haut se chargent dès l'ouverture (indicateur visible tant que les réponses, retardées de 1,5 s par le serveur local, ne sont pas arrivées)
    let cb = false; for (let k = 0; k < 40 && !cb; k++) { cb = await ev("!!$('hCards').querySelector('.status.busy')"); if (!cb) await sleep(100); }
    note(cb, 'cartes du haut : indicateur « chargement… » visible pendant leur chargement');
    // Export ZIP tout de suite : avis « téléchargement pas encore terminé », puis archive produite
    const zp = ev("rcZip([{ n: 'essai.txt', d: 'PaluAlerte' }], 'essai_avant.zip').then(() => 'ok', e => e.message)"); let seen = '';
    for (let k = 0; k < 40 && !seen; k++) { await sleep(150); seen = await ev("(document.getElementById('libNote') || {}).textContent || ''"); }
    note(/pas encore terminé/.test(seen), `export lancé avant la fin du téléchargement : avis affiché (« ${seen.slice(0, 90)}… »)`);
    const zr = await zp, zb = await dl(/^essai_avant\.zip$/); note(zr === 'ok' && zb && zb.slice(0, 2).toString() === 'PK', 'export lancé avant la fin du téléchargement : archive produite dès la bibliothèque reçue');
    note(!(await ev("!!document.getElementById('libNote')")), 'avis retiré une fois la bibliothèque reçue');
    // E1c : cartes du haut remplies dès l'ouverture par des demandes légères ; sections plus bas quand elles s'affichent (écran de téléphone) ; Afrique à son ouverture
    const apiN = re => reqs.filter(u => u.startsWith(ORIG + '/api/') && re.test(u)).length;
    await sleep(5000); const slugs = [...new Set(reqs.filter(u => /\/api\/owid/.test(u)).map(u => new URL(u).searchParams.get('slug')))];
    note(slugs.join() === 'incidence-of-malaria', `cartes du haut : seule la série d'incidence de l'OMS demandée à l'ouverture (${slugs.join(', ') || 'aucune'})`);
    note(apiN(/\/api\/dhs\?ep=data.*ML_PMAL_C_RDT/) >= 1 && !apiN(/ep=indicators/), `cartes du haut : deux indicateurs de prévalence des enquêtes (${apiN(/\/api\/dhs\?ep=data/)} demande(s)), pas la liste complète des indicateurs`);
    note(/indisponible pour le moment/.test(await ev("$('hCards').textContent")) && !(await ev("!!$('hCards').querySelector('.status.busy')")), 'cartes du haut : message court quand la source ne répond pas (serveur local : 503), indicateur retiré');
    const OA = /\/api\/owid\?slug=(estimated|number|death)/, o0 = apiN(OA), d0 = apiN(/ep=indicators/); await ev("$('hDhs').scrollIntoView()"); let busy = false;
    for (let k = 0; k < 40 && !busy; k++) { await sleep(100); busy = await ev("$('hDhsSt').classList.contains('busy')"); }
    for (let k = 0; k < 40 && apiN(/ep=indicators/) === d0; k++) await sleep(200);
    note(busy && apiN(/ep=indicators/) > d0, `section Enquêtes affichée : indicateur de chargement visible, données complètes des enquêtes demandées à ce moment`);
    for (let k = 0; k < 300 && await ev("$('hDhsSt').classList.contains('busy')"); k++) await sleep(200);
    note(!(await ev("$('hDhsSt').classList.contains('busy')")), `indicateur retiré à la fin du chargement (« ${(await ev("$('hDhsSt').textContent")).slice(0, 70)}… »)`);
    // (sur l'essai, les sections au-dessus des enquêtes sont courtes, faute de données : la section « Charge estimée » peut se charger au défilement, ce qui est voulu)
    const o1 = apiN(OA); await ev("goTab('vAfrique')"); for (let k = 0; k < 40 && apiN(OA) === o1; k++) await sleep(200);
    note(o0 === 0 && apiN(OA) > o1, `trois autres séries de l'OMS : aucune demande avant le défilement, demandées à l'ouverture de l'onglet Afrique (${apiN(OA) - o1} demande(s))`);
    await ev("goTab('vAccueil'); window.scrollTo(0, 0)");
    // Téléchargement en arrière-plan par le service hors ligne, après l'affichage
    let nc = 0; for (let k = 0; k < 120 && nc < 4; k++) { await sleep(500); nc = await cached(); }
    const L1 = libsServed(); note(nc === 4, `téléchargement en arrière-plan : ${nc} bibliothèque(s) sur 4 dans la copie locale`);
    note(L1.length >= 4 && L1.every(s => s.t >= tLoad), `bibliothèques demandées après l'affichage (${[...new Set(L1.map(s => s.u.slice(5)))].join(', ')})`);
    libMode = 'normal';
    await exports('en ligne', ORIG + '/');
    // A2. Fichier altéré : refusé avant exécution (empreinte SHA-256)
    // Le cache HTTP du navigateur (copie gardée un an) servirait sinon la copie saine sans redemander le serveur : il est vidé avant ce contrôle
    libMode = 'altéré'; await send('Network.clearBrowserCache', {}); await ev("(async () => { delete _loaded.jszip; delete window.JSZip; const c = await caches.open('palualerte-v4'); await c.delete(window.LIB_NET.jszip.p); })()");
    const alt = await ev("loadLib('jszip').then(() => 'exécutée', e => e.message)"); note(/SHA-256/.test(alt) && !(await ev("'JSZip' in window")), `fichier altéré refusé, non exécuté (« ${alt.slice(0, 80)}… »)`);
    // Serveur qui renvoie toujours un fichier abîmé : un seul nouvel essai (2 demandes en tout), pas de boucle, aucune demande ensuite
    // Attente d'une seconde : le service hors ligne peut encore être en train de garder la copie de l'essai précédent ; vidé trop tôt, le cache la
    // recevrait après coup et servirait la première demande sans passer par le serveur (une seule demande comptée, échec fortuit vu une fois)
    await sleep(1000);
    const nJ = () => served.filter(s => s.u.startsWith('/lib/jszip')).length, j0 = nJ() ; await send('Network.clearBrowserCache', {});
    await ev("(async () => { for (const n of await caches.keys()) await (await caches.open(n)).delete(window.LIB_NET.jszip.p); })()");
    const alt2 = await ev("loadLib('jszip').then(() => 'exécutée', e => e.message)"); const j1 = nJ(); await sleep(4000);
    note(/SHA-256/.test(alt2) && j1 - j0 === 2 && nJ() === j1, `fichier toujours abîmé : ${j1 - j0} demande(s) au serveur (premier essai et un seul nouvel essai), aucune après ${4} s, puis message à l'utilisateur`);
    // La copie altérée reste dans les caches (navigateur et service hors ligne) : reprise automatique attendue (copies effacées, nouvel essai sans cache)
    const nAlt = await ev("caches.match(window.LIB_NET.jszip.p).then(m => !!m)"); libMode = 'normal';
    const rep = await ev("loadLib('jszip').then(() => JSZip.version, e => e.message)");
    note(rep === '3.10.1', `copie altérée gardée en cache (${nAlt ? 'présente' : 'absente'} dans la copie locale) puis serveur sain : copie saine reprise automatiquement et exécutée (${rep})`);
    // A3. Mode hors ligne : page contrôlée, serveur arrêté, réseau coupé
    note(await ev("navigator.serviceWorker.ready.then(r => !!r.active)"), 'service hors ligne (/sw.js) actif');
    await send('Page.reload', {}); await ready(); await sleep(1500); note(await ev('!!navigator.serviceWorker.controller'), 'page contrôlée par le service hors ligne');
    server.closeAllConnections(); await new Promise(r => server.close(r)); await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    reqs.length = 0; fromSW.length = 0; const s1 = served.length; await send('Page.reload', {}); const okOff = await ready(); await sleep(2000);
    note(okOff && fromSW[0] === true, 'hors ligne (serveur arrêté, réseau coupé) : page rechargée depuis la copie locale');
    note(await ev(`(() => { const cv = document.createElement('canvas'); cv.width = 300; cv.height = 150; document.body.appendChild(cv); const ch = new Chart(cv, { type: 'bar', data: { labels: ['A', 'B'], datasets: [{ data: [3, 5] }] }, options: { animation: false, responsive: false } });
      const px = cv.getContext('2d').getImageData(0, 0, 300, 150).data.some((v, i) => i % 4 === 3 && v > 0); ch.destroy(); cv.remove(); return px; })()`), 'hors ligne : Chart.js dessine un graphique');
    let offC = ''; for (let k = 0; k < 60; k++) { offC = await ev("$('hCards').textContent"); if ((offC.match(/indisponible hors ligne/g) || []).length >= 2) break; await sleep(200); }
    note((offC.match(/indisponible hors ligne/g) || []).length >= 2, `hors ligne, cartes du haut jamais chargées en ligne : « indisponible hors ligne » (${(offC.match(/indisponible hors ligne/g) || []).length} carte(s))`);
    // E1c : section jamais chargée en ligne (le serveur local répond 503 aux /api/), hors ligne : message clair, plus d'indicateur
    await ev("$('hDhs').scrollIntoView()"); let offMsg = ''; for (let k = 0; k < 100; k++) { await sleep(200); offMsg = await ev("$('hDhsSt').classList.contains('busy') ? '' : $('hDhsSt').textContent"); if (/hors ligne/.test(offMsg)) break; }
    note(/indisponibles hors ligne/.test(offMsg), `hors ligne, données en direct jamais consultées : message clair (« ${offMsg.slice(0, 110)}… »)`);
    await ev("goTab('vAfrique')"); let offA = ''; for (let k = 0; k < 100; k++) { await sleep(200); offA = await ev("$('aStatus').textContent"); if (/hors ligne/.test(offA)) break; }
    note(/indisponibles hors ligne/.test(offA), `hors ligne, onglet Afrique : message clair (« ${offA.slice(0, 80)}… »)`); await ev("goTab('vAccueil')");
    await exports('hors ligne', ORIG + '/'); note(served.length === s1, 'hors ligne : aucune requête n\'a atteint le serveur');
    // Bibliothèque jamais téléchargée sur l'appareil, hors ligne : message clair
    await send('Network.clearBrowserCache', {}); const miss = await ev(`(async () => { delete _loaded.pptx; delete window.PptxGenJS; const c = await caches.open('palualerte-v4'); await c.delete(window.LIB_NET.pptx.p); try { await exportPptx('slides'); return 'réussi'; } catch (e) { return e.message; } })()`);
    note(/pas encore téléchargée/.test(miss), `hors ligne, bibliothèque absente : message clair (« ${miss.slice(0, 90)}… »)`);
    // B. Fichier unique, ouvert sans serveur (clé USB)
    reqs.length = 0; await send('Page.navigate', { url: SINGLE }); note(await ready(), 'fichier unique : page ouverte sans serveur'); await sleep(2000);
    note(await ev("['docx', 'jszip', 'xlsx', 'pptx', 'chart'].every(k => !!document.getElementById('lib-' + k)) && !window.LIB_NET"), 'fichier unique : les cinq bibliothèques dans la page');
    const ext2 = outside(reqs, SINGLE); note(!ext2.length, `fichier unique : aucune requête hors du fichier${ext2.length ? ' : ' + ext2.slice(0, 5).join(', ') : ''}`);
    await exports('fichier unique', SINGLE);
    if (errs.length) console.log('   Erreurs JavaScript : ' + errs.slice(0, 5).join(' | ')); note(!errs.length, 'aucune erreur JavaScript');
  } catch (e) { note(false, 'ERREUR ' + e.message); }
  finally { try { ws && ws.close(); } catch (e) { } proc.kill(); try { server.closeAllConnections(); server.close(); } catch (e) { } setTimeout(() => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { } }, 1500); }
  console.log(`\nHors ligne : ${ok} contrôle(s) réussi(s), ${ko} échec(s).`); setTimeout(() => process.exit(ko ? 1 : 0), 2000);
})();
