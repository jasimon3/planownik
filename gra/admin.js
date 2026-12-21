// Panel admina gry Wyścig RC – otwierany przyciskiem „Admin” w grze uruchomionej z Planownika (nie w grze rodzinnej).
// Ustawienia jazdy dla wszystkich graczy, usuwanie graczy, kasowanie wyników. Wszystko zapisuje się na serwerze gry (gra.php).
export default function openAdmin(ctx) {
  const {api, syncCfg, LS, COLORS, trackName, useCfg, after, CAR_COLORS, colOf, setSCols} = ctx;
  const TR = 'salon-sypialnia-2o';   // serwer wymaga nazwy toru przy każdym zapytaniu
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const fmt = ms => (ms / 1000).toFixed(2).replace('.', ',') + ' s';
  const plural = (n, a, b, c) => n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? b : c;
  const ROWS = [['v', 'Prędkość maks.'], ['acc', 'Przyspieszanie i hamowanie'], ['st', 'Skręt'], ['dr', 'Siła driftu (kąt poślizgu)']];
  let CFG = {v: 1, acc: 1, st: 1, dr: 1, auto: true}, DATA = null;

  document.getElementById('admP')?.remove();
  const P = document.createElement('div'); P.id = 'admP';
  P.style.cssText = 'position:fixed;inset:0;z-index:50;background:rgba(15,23,42,.55);overflow:auto;padding:16px 10px;font:15px/1.45 system-ui,sans-serif;color:#1f2937';
  P.innerHTML = `<div style="max-width:560px;margin:0 auto;background:#fff;border-radius:16px;padding:16px 16px 20px;box-shadow:0 10px 40px #0005">
    <div style="display:flex;justify-content:space-between;align-items:center"><h2 style="margin:0;font-size:20px">Admin</h2><button class="btn" id="aClose">Zamknij</button></div>
    <div id="aMsg" style="display:none;margin-top:10px;background:#111827;color:#fff;border-radius:10px;padding:8px 12px"></div>
    <div id="aConn" style="color:#6b7280;font-size:13px;margin:6px 0 4px">Łączę z serwerem gry…</div>
    <h3 style="margin:16px 0 4px">Ustawienia jazdy (dla wszystkich)</h3>
    <div style="color:#6b7280;font-size:13px">100% to ustawienie domyślne. Gracze dostaną zmiany przy najbliższym otwarciu menu.</div>
    <div id="aSl"></div>
    <label style="display:flex;gap:8px;align-items:center;margin-top:6px"><input type="checkbox" id="aAuto" style="width:20px;height:20px"> Auto-drift</label>
    <div style="display:flex;justify-content:space-between;gap:8px;margin-top:10px"><button class="btn" id="aDef">Przywróć domyślne</button><button class="btn pri" id="aSave">Zapisz dla wszystkich</button></div>
    <div id="aInfo" style="color:#6b7280;font-size:13px;margin-top:6px"></div>
    <h3 style="margin:18px 0 4px">Kod rodzinny</h3>
    <div style="color:#6b7280;font-size:13px">Rodzina wpisuje go raz w grze (planownik.simon.vot.pl/gra/) albo dostaje link /gra/?k=KOD. Pozwala tylko grać i zapisywać wyniki.</div>
    <div style="display:flex;gap:8px;margin-top:8px"><input type="text" id="aKod" inputmode="numeric" maxlength="8" style="flex:1;padding:9px 10px;border:1px solid #c5cbd3;border-radius:10px;font:inherit"><button class="btn pri" id="aKodOk">Zmień kod</button></div>
    <h3 style="margin:18px 0 4px">Gracze</h3>
    <div style="color:#6b7280;font-size:13px">Kolor ustawiony tutaj obowiązuje gracza na wszystkich telefonach. Usunięcie kasuje gracza ze wszystkich tras, także na telefonach rodziny przy ich synchronizacji.</div>
    <table style="width:100%;border-collapse:collapse"><tbody id="aPl"></tbody></table>
    <h3 style="margin:18px 0 4px">Wyniki</h3>
    <table style="width:100%;border-collapse:collapse"><tbody id="aTr"></tbody></table>
    <div style="margin-top:10px"><button class="btn" id="aAll" style="color:#b91c1c">Skasuj wszystkie wyniki</button></div>
  </div>`;
  document.body.appendChild(P);
  const $ = s => P.querySelector(s);
  const msg = t => { const m = $('#aMsg'); m.textContent = t; m.style.display = 'block'; clearTimeout(msg.t); msg.t = setTimeout(() => m.style.display = 'none', 3000); };
  $('#aClose').onclick = () => { P.remove(); after && after(); };

  function sliders() {
    $('#aSl').innerHTML = ROWS.map(([k, n]) => `<div style="margin:10px 0"><div style="display:flex;justify-content:space-between;font-weight:600">${n}<span id="av_${k}">${Math.round(CFG[k] * 100)}%</span></div><input type="range" min="50" max="150" step="5" value="${Math.round(CFG[k] * 100)}" data-k="${k}" style="width:100%"></div>`).join('');
    $('#aSl').querySelectorAll('input').forEach(i => i.oninput = () => { CFG[i.dataset.k] = +i.value / 100; $('#av_' + i.dataset.k).textContent = i.value + '%'; });
    $('#aAuto').checked = CFG.auto !== false;
  }
  const td = 'padding:7px 4px;border-bottom:1px solid #e5e7eb;vertical-align:middle';
  function lists() {
    const T = DATA ? DATA.tracks : {}, pl = {};
    for (const l of Object.values(T)) for (const [n, r] of Object.entries(l)) { const p = pl[n] = pl[n] || {n: 0, c: r.c || 0}; p.n++; }
    const P2 = Object.entries(pl).sort((a, b) => a[0].localeCompare(b[0], 'pl'));
    $('#aPl').innerHTML = P2.length ? P2.map(([n, p]) => { const c = colOf ? colOf(n) : p.c, sc = DATA && DATA.cols && DATA.cols[n] != null;
      return `<tr><td style="${td}"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;background:${COLORS[c] || COLORS[0]}"></span>${esc(n)}<div><select data-c="${esc(n)}" style="margin-top:4px;font:14px system-ui,sans-serif;padding:3px 6px;border-radius:8px;border:1px solid #c5cbd3;background:#fff">${(CAR_COLORS || []).map(([h, nm, e], i) => `<option value="${i}"${i === c ? ' selected' : ''}>${e} ${nm}</option>`).join('')}${sc ? '<option value="-1">↺ jak w grze</option>' : ''}</select></div></td><td style="${td};color:#6b7280">${p.n} ${plural(p.n, 'trasa', 'trasy', 'tras')}</td><td style="${td};text-align:right"><button data-n="${esc(n)}" style="border:0;background:none;color:#b91c1c;font:700 20px system-ui;cursor:pointer">×</button></td></tr>`; }).join('') : `<tr><td style="${td};color:#6b7280">Brak graczy z wynikami.</td></tr>`;
    $('#aPl').querySelectorAll('select').forEach(q => q.onchange = async () => { const n = q.dataset.c, v = +q.value;
      try { const j = await api({op: 'cols', cols: {[n]: v}, track: TR}); DATA.cols = j.cols || {}; setSCols && setSCols(DATA.cols); msg(v < 0 ? 'Przywrócono kolor z gry: ' + n : 'Zapisano kolor gracza ' + n); lists(); }
      catch (e) { msg('Nie zapisano: ' + e.message + '. Sprawdź, czy na serwerze jest najnowszy gra.php.'); } });
    $('#aPl').querySelectorAll('button').forEach(b => b.onclick = async () => { const n = b.dataset.n; if (!confirm('Usunąć gracza „' + n + '” ze wszystkich tras?')) return;
      try { await api({op: 'del', name: n, track: TR}); msg('Usunięto gracza ' + n); load(); } catch (e) { msg('Błąd: ' + e.message); } });
    const T2 = Object.entries(T).filter(([, l]) => Object.keys(l).length);
    $('#aTr').innerHTML = T2.length ? T2.map(([id, l]) => { const k = Object.keys(l).length, best = Object.entries(l).sort((a, b) => a[1].t - b[1].t)[0];
      return `<tr><td style="${td}"><b>${esc(trackName(id) || id)}</b><div style="color:#6b7280;font-size:13px">${k} ${plural(k, 'gracz', 'graczy', 'graczy')} · najlepszy: ${esc(best[0])} ${fmt(best[1].t)}</div></td><td style="${td};text-align:right"><button class="btn" data-id="${esc(id)}" style="color:#b91c1c">Skasuj</button></td></tr>`; }).join('') : `<tr><td style="${td};color:#6b7280">Brak wyników.</td></tr>`;
    $('#aTr').querySelectorAll('button').forEach(b => b.onclick = async () => { const id = b.dataset.id; if (!confirm('Skasować wyniki trasy „' + (trackName(id) || id) + '”?')) return;
      try { await api({op: 'reset', track: id}); msg('Skasowano wyniki trasy'); load(); } catch (e) { msg('Błąd: ' + e.message); } });
  }
  async function load() {
    if (!syncCfg()) { $('#aConn').textContent = 'Na tym urządzeniu nie ma synchronizacji: ustaw ją w Planowniku albo w menu gry (Synchronizacja…).'; sliders(); lists(); return; }
    try { DATA = await api({op: 'all', track: TR}); $('#aConn').textContent = 'Połączono z serwerem gry.';
      $('#aKod').value = DATA.kod || ''; setSCols && setSCols(DATA.cols || {});
      if (DATA.cfg) CFG = {v: DATA.cfg.v, acc: DATA.cfg.acc, st: DATA.cfg.st, dr: DATA.cfg.dr, auto: DATA.cfg.auto !== false};
      $('#aInfo').textContent = DATA.cfg && DATA.cfg.ts ? 'Ostatnia zmiana: ' + new Date(DATA.cfg.ts).toLocaleString('pl-PL') : 'Na serwerze są ustawienia domyślne.';
    } catch (e) { $('#aConn').textContent = 'Błąd połączenia: ' + e.message + '. Sprawdź, czy na serwerze jest najnowszy gra.php.'; }
    sliders(); lists();
  }
  $('#aKodOk').onclick = async () => { const c = $('#aKod').value.trim(); if (!/^[0-9]{4,8}$/.test(c)) return msg('Kod: 4–8 cyfr');
    if (!confirm('Zmienić kod rodzinny na ' + c + '? Telefony rodziny poproszą o nowy kod.')) return;
    try { await api({op: 'famset', code: c, track: TR}); msg('Nowy kod rodzinny: ' + c); load(); } catch (e) { msg('Nie zmieniono: ' + e.message); } };
  $('#aDef').onclick = () => { CFG = {v: 1, acc: 1, st: 1, dr: 1, auto: true}; sliders(); msg('Przywrócono 100% – zapisz, żeby obowiązywało wszystkich'); };
  $('#aSave').onclick = async () => { CFG.auto = $('#aAuto').checked; try { await api({op: 'cfg', cfg: CFG, track: TR}); useCfg && useCfg(CFG); msg('Zapisano ustawienia jazdy dla wszystkich'); load(); } catch (e) { msg('Nie zapisano: ' + e.message); } };
  $('#aAll').onclick = async () => { if (!confirm('Skasować WSZYSTKIE wyniki na wszystkich trasach?') || !confirm('Na pewno? Tego nie da się cofnąć.')) return;
    try { await api({op: 'reset', all: true, track: TR}); msg('Skasowano wszystkie wyniki'); load(); } catch (e) { msg('Błąd: ' + e.message); } };
  load();
}
