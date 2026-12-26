/* ===================== 4.0 : espace de l'auteur, tuiles, sélecteurs de pays ===================== */
let DSPUB = null, DSFILE = null;
const apiBase = () => API === null ? null : (API || '');
async function dsList() { const st = $('dsSt'), box = $('dsList'), fr = LANG === 'fr'; if (apiBase() === null) { st.textContent = L('Disponible dans la version publiée.', 'Available in the published version.'); return; }
  try { const r = await fetch(apiBase() + '/api/data/list'), j = await r.json(); if (!r.ok) throw new Error(j.erreur || r.status); DSPUB = j;
    st.className = 'status'; st.textContent = j.length ? (fr ? `${j.length} série(s) publiée(s).` : `${j.length} published series.`) : L('Aucune série publiée pour le moment.', 'No series published yet.');
    box.innerHTML = j.length ? `<div class="tw"><table><thead><tr><th>${L('Série', 'Series')}</th><th>${L('Type', 'Type')}</th><th>${L('Source', 'Source')}</th><th>${L('Mise à jour', 'Updated')}</th><th></th></tr></thead><tbody>${j.map(d => `<tr><td style="white-space:normal"><b>${esc(d.title || d.name)}</b><br><span class="cap">${esc(d.desc || '')}</span></td><td>${esc(d.type || '')}</td><td>${esc(d.source || '')}</td><td>${d.updated ? new Date(d.updated).toLocaleDateString(fr ? 'fr-FR' : 'en-GB') : ''}${d.version > 1 ? ' · v' + d.version : ''}</td>
      <td class="noprint"><button class="b" data-open="${d.name}" data-t="${d.type}">${d.type === 'district' ? L('Ouvrir dans District', 'Open in District') : d.type === 'zones' ? L('Ouvrir dans Pays', 'Open in Country') : L('Analyser', 'Analyse')}</button> <button class="b" data-ana="${d.name}">${L('Analyse et rapport', 'Analysis')}</button> <button class="b" data-csv="${d.name}">CSV</button> <button class="b dsdel" data-del="${d.name}" hidden>${L('Retirer', 'Remove')}</button></td></tr>`).join('')}</tbody></table></div>` : '';
    box.querySelectorAll('[data-open]').forEach(b => b.onclick = () => dsOpen(b.dataset.open, b.dataset.t)); box.querySelectorAll('[data-ana]').forEach(b => b.onclick = () => dsOpen(b.dataset.ana, 'autre'));
    box.querySelectorAll('[data-csv]').forEach(b => b.onclick = async () => download(b.dataset.csv + '.csv', await dsGet(b.dataset.csv)));
    box.querySelectorAll('[data-del]').forEach(b => { b.hidden = !$('dsKey').value; b.onclick = () => dsDel(b.dataset.del); });
    renderTiles();
  } catch (e) { st.className = 'status'; st.textContent = /503|KV|configur/.test(e.message) ? L('L\'espace de l\'auteur n\'est pas encore activé sur ce serveur (voir Aide, rubrique « Espace de l\'auteur »).', 'The author space is not yet enabled on this server (see Help, "Author space" section).') : L('Liste indisponible : ', 'List unavailable: ') + e.message; } }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
async function dsGet(name) { const r = await fetch(apiBase() + '/api/data/get?name=' + encodeURIComponent(name)); if (!r.ok) throw new Error(r.status); return r.text(); }
function goTab(v) { const b = document.querySelector(`#tabs button[data-v="${v}"]`); if (b) b.click(); }
async function dsOpen(name, type) { const st = $('dsSt'); try { const csv = await dsGet(name), meta = (DSPUB || []).find(d => d.name === name) || {};
    if (type === 'district') { $('dCsv').value = csv; delete $('dCsv').dataset.demo; $('dName').value = meta.title || name; goTab('vDistrict'); $('dRun').click(); }
    else if (type === 'zones') { $('pCsv').value = csv; delete $('pCsv').dataset.demo; goTab('vPays'); $('pRun').click(); }
    else { goTab('vAnalyse'); loadDataset(csv, meta.title || name, 'user'); }
  } catch (e) { st.className = 'status err'; st.textContent = e.message; } }
async function dsDel(name) { const st = $('dsAdmSt'); if (!confirmInline(name)) return;
  try { const r = await fetch(apiBase() + '/api/data/del?name=' + encodeURIComponent(name), { method: 'POST', headers: { 'x-admin-key': $('dsKey').value } }), j = await r.json(); if (!r.ok) throw new Error(j.erreur || r.status); st.className = 'status'; st.textContent = L('Série retirée : ', 'Series removed: ') + name; dsList(); } catch (e) { st.className = 'status err'; st.textContent = e.message; } }
// confirmation sans boîte de dialogue du navigateur : deux clics
let DELARM = null; function confirmInline(name) { if (DELARM === name) { DELARM = null; return true; } DELARM = name; $('dsAdmSt').className = 'status err'; $('dsAdmSt').textContent = L('Cliquez une seconde fois sur « Retirer » pour confirmer.', 'Click « Remove » again to confirm.'); return false; }
let DSQC = null;
async function dsPut() { const st = $('dsAdmSt'), name = $('dsName').value.trim().toLowerCase();
  try { if (!$('dsKey').value) throw new Error(L('saisissez la clé d\'administration', 'enter the admin key')); if (!/^[a-z0-9_-]{2,60}$/.test(name)) throw new Error(L('identifiant invalide (lettres minuscules, chiffres, _ ou -)', 'invalid identifier'));
    if (!DSFILE) throw new Error(L('choisissez un fichier', 'choose a file'));
    const head = DSFILE.split(/\r?\n/)[0]; if (/(^|[;,\t"])(caseid|hhid|v001|v005|hv001|hv005|midx|b16)([;,\t"]|$)/i.test(head)) throw new Error(L('ce fichier contient des données individuelles d\'EDS : il ne peut pas être publié. Analysez-le localement dans Analyse et rapport.', 'this file contains individual DHS data and cannot be published. Analyse it locally in Analysis and report.'));
    const Q = qcFile(DSFILE), sig = name + ':' + DSFILE.length; if ($('qcRep')) $('qcRep').remove(); st.insertAdjacentHTML('afterend', qcHTML(Q));
    if (Q.err.length && DSQC !== sig) { DSQC = sig; st.className = 'status err'; st.textContent = L('Erreurs détectées : voir le contrôle qualité ci-dessous.', 'Errors detected: see the quality check below.'); return; }
    const desc = $('dsDesc').value + (Q.err.length ? L(` [contrôle qualité : ${Q.err.length} erreur(s) signalée(s) au dépôt]`, ` [quality check: ${Q.err.length} error(s) flagged at upload]`) : '');
    const q = new URLSearchParams({ name, title: $('dsTitleIn').value, type: $('dsType').value, source: $('dsSrc').value, desc });
    st.className = 'status'; st.textContent = L('Envoi…', 'Uploading…');
    const r = await fetch(apiBase() + '/api/data/put?' + q, { method: 'POST', headers: { 'x-admin-key': $('dsKey').value, 'content-type': 'text/csv; charset=utf-8' }, body: DSFILE }), j = await r.json(); if (!r.ok) throw new Error(j.erreur || r.status);
    st.textContent = L('Série publiée : ', 'Series published: ') + name + (j.version > 1 ? L(` (version ${j.version} ; la précédente est conservée)`, ` (version ${j.version}; the previous one is kept)`) : ''); DSQC = null; DSFILE = null; $('dsFileSt').textContent = ''; dsList();
  } catch (e) { st.className = 'status err'; st.textContent = e.message; } }
function renderTiles() { const fr = LANG === 'fr', n = (DSPUB || []).length, T = [
  ['vSante', L('Analyses de santé publique', 'Public health analyses'), L('Cibles OMS, inégalités, voisins, climat et prévalence', 'WHO targets, inequalities, neighbours, climate')],
  ['vDistrict', L('Alerte précoce du district', 'District early warning'), L('Seuils, prévision et bulletin à partir des cas mensuels', 'Thresholds, forecast and bulletin from monthly cases')],
  ['vAnalyse', L('Analyse de vos données', 'Analyse your data'), L('Enquête pondérée, série chronologique, zones', 'Weighted survey, time series, areas')],
  ['vDonnees', L('Données de l\'auteur', 'Author\'s data'), n ? (fr ? `${n} série(s) DHIS2 et tableaux publiés` : `${n} published series`) : L('Séries DHIS2 et tableaux mis à jour par l\'auteur', 'DHIS2 series updated by the author')],
  ['vMethodes', L('Méthodes et références', 'Methods and references'), L('Sources, contrôles de qualité, formules', 'Sources, quality control, formulas')]];
  $('tiles').innerHTML = T.map(([v, a, b]) => `<button class="tile" data-go="${v}"><b>${a}</b><span>${b}</span></button>`).join(''); $('tiles').querySelectorAll('[data-go]').forEach(b => b.onclick = () => goTab(b.dataset.go)); }
function setupV4() {
  const fillSel = () => document.querySelectorAll('.ctrySel').forEach(s => { s.innerHTML = countryOptions(); s.value = CUR; s.onchange = () => setCountry(s.value); });
  fillSel(); renderTiles(); renderGuide(); $('logoHome').onclick = e => { e.preventDefault(); goTab('vAccueil'); };
  $('spRun').onclick = () => renderSante();
  document.querySelector('#tabs button[data-v="vSante"]').addEventListener('click', () => { if (!SP || SP.iso !== CUR) { if (API !== null) renderSante(); else $('spSt').textContent = L('Disponible dans la version publiée.', 'Available in the published version.'); } });
  document.querySelector('#tabs button[data-v="vDonnees"]').addEventListener('click', () => dsList());
  // Estimations de l'OMS pour l'onglet Afrique : demandées à sa première ouverture (étape E1c), sauf si des données y ont déjà été chargées
  document.querySelector('#tabs button[data-v="vAfrique"]').addEventListener('click', () => { if (!AF && API !== null) loadAfricaReal(false); });
  $('dsFile').addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; try { const tx = /\.xlsx?$/i.test(f.name) ? await readAnyFile(f) : await f.text(); DSFILE = tx; $('dsFileSt').textContent = `${f.name} : ${tx.split(/\r?\n/).filter(Boolean).length - 1} ${L('lignes', 'rows')}`; if (!$('dsName').value) $('dsName').value = norm(f.name.replace(/\.\w+$/, '')).replace(/[^a-z0-9]+/g, '_').slice(0, 40); if (!$('dsTitleIn').value) $('dsTitleIn').value = f.name.replace(/\.\w+$/, ''); } catch (er) { $('dsFileSt').textContent = er.message; } e.target.value = ''; });
  $('dsPut').onclick = dsPut; $('dsKey').addEventListener('input', () => document.querySelectorAll('.dsdel').forEach(b => b.hidden = !$('dsKey').value));
  return fillSel; }
