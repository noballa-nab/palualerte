// PaluAlerte : bibliothèques intégrées et mode hors ligne (étape E1), dans Chrome sans fenêtre.
// 1. La page est servie en local par le Worker lui-même (dist/worker.js, sans Cloudflare) ; Chrome refuse toute adresse autre que localhost
//    (--host-resolver-rules), et chaque requête est notée : au chargement, puis pendant les exports ZIP (JSZip), PowerPoint (PptxGenJS),
//    Word (docx) et la lecture d'un fichier Excel (SheetJS). Attendu : aucune requête hors de la page, aucune requête pendant les exports.
// 2. Mode hors ligne : une fois le service hors ligne actif, le serveur est arrêté et Chrome passe hors ligne ; la page est rechargée
//    depuis la copie locale, puis les mêmes exports sont refaits.
// Usage (dans tests/) : node essai_hors_ligne.js [chemin de chrome.exe]  →  « Hors ligne : N contrôles réussis, 0 échec »
const { spawn } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), { pathToFileURL } = require('url');
const CHROME = process.argv[2] || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => fs.existsSync(p));
if (!CHROME) { console.log('Chrome introuvable'); process.exit(1); }
const PORT = 9466, WEB = 8797, ORIG = `http://localhost:${WEB}`, sleep = ms => new Promise(r => setTimeout(r, ms));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'palu_hl_')), prof = path.join(tmp, 'profil'), DL = path.join(tmp, 'telechargements'); fs.mkdirSync(DL);
let ok = 0, ko = 0; const note = (c, m) => { if (c) ok++; else ko++; console.log((c ? 'RÉUSSI : ' : 'ÉCHEC  : ') + m); };

(async () => {
  // Worker en module ES (copie .mjs), appelé comme le ferait Cloudflare ; les routes /api/ ne sont pas relayées (aucun appel aux sources de données)
  const mjs = path.join(tmp, 'worker.mjs'); fs.copyFileSync(path.resolve(__dirname, '../dist/worker.js'), mjs); const worker = (await import(pathToFileURL(mjs).href)).default;
  const served = []; const server = http.createServer(async (req, res) => { served.push(req.url);
    if (req.url.startsWith('/api/')) { res.writeHead(503, { 'content-type': 'application/json' }); res.end('{"erreur":"essai local"}'); return; }
    const r = await worker.fetch(new Request(ORIG + req.url, { method: req.method }), {}, { waitUntil() { } }); const h = {}; r.headers.forEach((v, k) => { h[k] = v; });
    res.writeHead(r.status, h); res.end(Buffer.from(await r.arrayBuffer())); });
  await new Promise(r => server.listen(WEB, r));
  const proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1200,1600', `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`,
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
    const outside = L => L.filter(u => !u.startsWith(ORIG + '/') && !/^(data|blob):/.test(u));
    // Fichier téléchargé : attendu, archive ZIP (signature « PK »)
    const dl = async (re, ms = 60000) => { for (let k = 0; k < ms / 250; k++) { const f = fs.readdirSync(DL).find(n => re.test(n) && !n.endsWith('.crdownload')); if (f) { await sleep(300); const b = fs.readFileSync(path.join(DL, f)); fs.rmSync(path.join(DL, f)); return b; } await sleep(250); } return null; };
    const exports = async (tag) => { reqs.length = 0; const s0 = served.length;
      await ev("rcZip([{ n: 'essai.txt', d: 'PaluAlerte' }], 'essai_e1.zip')"); const z = await dl(/^essai_e1\.zip$/);
      note(z && z.slice(0, 2).toString() === 'PK', `${tag} : export ZIP (JSZip ${await ev('JSZip.version')}) : archive produite`);
      const x = await ev(`(async () => { await loadLib('xlsx'); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['district', 'cas'], ['Labé', 128]]), 'f');
        const arr = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }); return await readAnyFile(new File([arr], 'essai.xlsx')); })()`);
      note(/district;cas\s+Labé;128/.test(x), `${tag} : lecture d'un fichier Excel (SheetJS ${await ev('XLSX.version')}) : ${JSON.stringify(x.trim())}`);
      await ev(`(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)); if (!(PRJ && PRJ.res)) { goTab('vProjet'); await wait(500); $('pjEx2').click(); await wait(800); $('pjRun').click(); for (let k = 0; k < 80 && !(PRJ.res && PRJ.rep); k++) await wait(250); await wait(1500); }
        await exportPptx('slides'); })()`); const p = await dl(/^communication_.*\.pptx$/);
      note(p && p.slice(0, 2).toString() === 'PK', `${tag} : export PowerPoint (PptxGenJS ${await ev('PptxGenJS.version || (new PptxGenJS()).version')}) : présentation produite`);
      note(await ev('JSZip.version') === '3.10.1', `${tag} : JSZip 3.10.1 toujours en place après PptxGenJS (qui embarque JSZip 3.5.0)`);
      await ev("rcZip([{ n: 'essai.txt', d: 'PaluAlerte' }], 'essai_e1b.zip')"); const z2 = await dl(/^essai_e1b\.zip$/); note(z2 && z2.slice(0, 2).toString() === 'PK', `${tag} : export ZIP après l'export PowerPoint`);
      const d = await ev(`(async () => { await loadLib('docx'); const doc = new docx.Document({ sections: [{ children: [new docx.Paragraph('PaluAlerte')] }] }); const b = await docx.Packer.toBlob(doc); return String.fromCharCode(...new Uint8Array(await b.arrayBuffer()).slice(0, 2)); })()`);
      note(d === 'PK', `${tag} : export Word (docx) : document produit`);
      const out = outside(reqs), loc = served.slice(s0); note(!out.length, `${tag} : aucune requête hors de la page pendant les exports${out.length ? ' : ' + out.slice(0, 5).join(', ') : ''}`);
      note(!loc.length, `${tag} : aucune requête au serveur pendant les exports${loc.length ? ' : ' + loc.slice(0, 5).join(', ') : ''}`); };

    // 1. Chargement de la page
    await send('Page.navigate', { url: ORIG + '/' }); note(await ready(), 'page chargée'); await sleep(3000);
    const load = reqs.slice(), ext = outside(load), apis = load.filter(u => u.startsWith(ORIG + '/api/'));
    console.log('   Requêtes au chargement : ' + load.map(page).join(', '));
    note(!ext.length, `chargement : aucune requête hors de la page${ext.length ? ' : ' + ext.join(', ') : ''}`);
    // Données en direct (climat NASA POWER, OWID, DHS) : demandées au Worker de PaluAlerte lui-même, qui les relaie ; aucune bibliothèque en jeu (information, pas un contrôle)
    console.log(`   Information : ${apis.length} demande(s) de données en direct au Worker de PaluAlerte (/api/), qui les relaie : ${[...new Set(apis.map(u => page(u).split('?')[0]))].join(', ')}`);
    note(await ev("typeof Chart === 'function' && Chart.version === '4.4.1'"), `Chart.js ${await ev("typeof Chart === 'function' ? Chart.version : 'absent'")} intégré et exécuté au chargement`);
    note(await ev("!['docx', 'JSZip', 'XLSX', 'PptxGenJS'].some(g => g in window)"), 'docx, JSZip, SheetJS et PptxGenJS non exécutés au chargement (premier usage seulement)');
    await exports('en ligne');
    // 2. Mode hors ligne : service actif, page mise en copie locale par un rechargement, puis serveur arrêté et Chrome hors ligne
    note(await ev("navigator.serviceWorker.ready.then(r => !!r.active)"), 'service hors ligne (/sw.js) actif');
    reqs.length = 0; fromSW.length = 0; await send('Page.reload', {}); await ready(); await sleep(1500);
    note(await ev('!!navigator.serviceWorker.controller'), 'page contrôlée par le service hors ligne');
    server.closeAllConnections(); await new Promise(r => server.close(r)); await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    reqs.length = 0; fromSW.length = 0; const s1 = served.length; await send('Page.reload', {}); const okOff = await ready(); await sleep(2000);
    note(okOff && fromSW[0] === true, 'hors ligne (serveur arrêté, réseau coupé) : page rechargée depuis la copie locale');
    note(await ev(`(() => { const cv = document.createElement('canvas'); cv.width = 300; cv.height = 150; document.body.appendChild(cv); const ch = new Chart(cv, { type: 'bar', data: { labels: ['A', 'B'], datasets: [{ data: [3, 5] }] }, options: { animation: false, responsive: false } });
      const px = cv.getContext('2d').getImageData(0, 0, 300, 150).data.some((v, i) => i % 4 === 3 && v > 0); ch.destroy(); cv.remove(); return px; })()`), 'hors ligne : Chart.js dessine un graphique');
    note(served.length === s1, 'hors ligne : aucune requête n\'a atteint le serveur');
    await exports('hors ligne');
    if (errs.length) console.log('   Erreurs JavaScript : ' + errs.slice(0, 5).join(' | ')); note(!errs.length, 'aucune erreur JavaScript');
  } catch (e) { note(false, 'ERREUR ' + e.message); }
  finally { try { ws && ws.close(); } catch (e) { } proc.kill(); try { server.closeAllConnections(); server.close(); } catch (e) { } setTimeout(() => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { } }, 1500); }
  console.log(`\nHors ligne : ${ok} contrôle(s) réussi(s), ${ko} échec(s).`); setTimeout(() => process.exit(ko ? 1 : 0), 2000);
})();
