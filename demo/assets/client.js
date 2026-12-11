'use strict';
// Verbindung zum Server und gemeinsame Darstellung (Tische, Gruppen, Turnierbaum).
const PBC = (() => {
  let ws, st = null, ref = 0, skew = 0; // skew: Serverzeit minus Gerätezeit (für die Shot Clock)
  const handlers = [], pending = {}, connHandlers = [];
  const BYE = '__FREILOS__';
  const ACTIVE = ['called', 'live', 'confirm'];

  function onMsg(m) {
    if (m.t === 'state') { st = m.state; if (st && st.now) skew = st.now - Date.now(); handlers.forEach(h => h(st)); return; }
    const p = m.ref && pending[m.ref];
    if (p) { delete pending[m.ref]; m.t === 'err' ? p.rej(new Error(m.msg)) : p.res(m); }
  }
  function connect() {
    if (window.PBC_DEMO) { ws = window.PBC_DEMO.connect(onMsg); connHandlers.forEach(h => h(true)); return; }
    ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
    ws.onopen = () => connHandlers.forEach(h => h(true));
    ws.onclose = () => { connHandlers.forEach(h => h(false)); setTimeout(connect, 1500); };
    ws.onmessage = e => onMsg(JSON.parse(e.data));
  }
  function send(msg) {
    return new Promise((res, rej) => {
      // offline = true: die Nachricht kam (vielleicht) nicht an, das Tablet darf sie später erneut schicken
      const off = t => Object.assign(new Error(t), { offline: true });
      if (!ws || ws.readyState !== 1) return rej(off('Keine Verbindung zum Server. Bitte WLAN prüfen.'));
      const r = ++ref; msg.ref = r; pending[r] = { res, rej };
      ws.send(JSON.stringify(msg));
      // Tablet-Eingaben warten nur kurz; antwortet der Server nicht, Verbindung neu aufbauen
      setTimeout(() => {
        if (!pending[r]) return;
        delete pending[r]; rej(off('Der Server antwortet nicht.'));
        if (!window.PBC_DEMO && ws && ws.readyState === 1) try { ws.close(); } catch { /* egal */ }
      }, msg.t === 'table' ? 3000 : 8000);
    });
  }

  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const discName = d => (d === '14.1' ? '14.1 endlos' : d === 'multi' ? 'Multiball (8/9/10)' : d === 'multiL' ? 'Multiball Light (9/10)' : d + '-Ball');
  const modeName = m => ({ ko: 'K.-o.', double: 'Doppel-K.-o., letzte 8 K.-o.', double2: 'Doppel-K.-o. bis zum Finale', sudden: 'Sudden Death', groups: 'Gruppen + K.-o.' }[m] || m);
  // Shot Clock einer laufenden Partie: Restsekunden (aufgerundet) oder null, wenn keine Uhr läuft/angezeigt wird
  const clockLeft = m => {
    const c = m && m.status === 'live' && m.clk;
    if (!c) return null;
    const l = c.run ? Math.max(0, c.left - (Date.now() + skew - c.at) / 1000) : c.left;
    return Math.ceil(l - 1e-6);
  };
  const raceFor = (t, m) => (m.race != null ? m.race : m.stage === 'G' ? t.race : t.raceKo);
  // Ligaspieltage, die gerade laufen (Partien an den Tischen)
  const ligaDays = s => Object.values((s && s.liga && s.liga.days) || {}).filter(d => d.stage !== 'done');
  // Was läuft an Tisch nr? Turnier oder Ligaspieltag. t ist für Ligapartien so angepasst, dass t.disc die Disziplin der Partie ist.
  const findAt = (s, nr) => {
    if (!s || !nr) return null;
    const cur = s.current;
    const m0 = cur && atTable(cur, nr);
    // Multiball: t.disc ist die gewählte Disziplin der Partie (vor der Wahl bleibt „multi“)
    if (m0) return { t: cur.choices && m0.disc ? Object.assign({}, cur, { disc: m0.disc }) : cur, m: m0 };
    for (const d of ligaDays(s)) { const m = atTable(d, nr); if (m) return { t: Object.assign({}, d, { disc: m.disc }), m, liga: d }; }
    return null;
  };
  // Stand eines Ligaspieltags: Punkte (1 je Partie) und Spiele (nur 8-/9-/10-Ball)
  const ligaTotals = d => {
    const t = { pkt: [0, 0], sp: [0, 0], done: 0 };
    Object.values(d.matches).forEach(m => { if (m.status !== 'done') return; t.done++; t.pkt[m.winner]++; if (m.disc !== '14.1') { t.sp[0] += m.score[0]; t.sp[1] += m.score[1]; } });
    return t;
  };
  const name = p => (p === BYE ? 'Freilos' : p == null ? 'offen' : p);
  const matches = t => Object.values(t.matches);
  // fr: von der Turnierleitung wieder aufgerufen (steht vor allen wartenden Spielen)
  const qEff = m => (m.fr != null ? -1e9 + m.fr : m.lp != null ? m.lp : m.prio);
  const queueOrder = (a, b) => qEff(a) - qEff(b) || (a.lp != null) - (b.lp != null) || (a.ls || 0) - (b.ls || 0) || a.idx - b.idx;
  const atTable = (t, nr) => matches(t).find(m => m.table === nr && ACTIVE.includes(m.status));
  const statusText = m => m.bye ? 'Freilos' : ({
    pending: 'wartet', ready: 'wartet auf Tisch', called: `Tisch ${m.table} · aufgerufen`,
    live: `Tisch ${m.table} · läuft`, confirm: `Tisch ${m.table} · Bestätigung`, done: 'beendet',
  }[m.status]);
  const metaLine = t => metaLine0(t) + (t.mode === 'sudden' ? ` · ${t.lives} Leben` : '');
  const metaLine0 = t => t.disc === '14.1'
    ? `${discName(t.disc)} · ${modeName(t.mode)} · auf ${t.race} Punkte${t.raceKo !== t.race ? ' / K.-o. ' + t.raceKo : ''}`
    : `${discName(t.disc)} · ${modeName(t.mode)} · Race to ${t.race}${t.raceKo !== t.race ? ' / K.-o. ' + t.raceKo : ''} · ${t.brk === 'winner' ? 'Winnerbreak' : 'Wechselbreak'}${t.clock ? ' · Shot Clock' : ''}`;
  // 14.1-Statistik eines Spiels: Aufnahmen und Höchstserie (laufend aus m.st, danach aus m.inn/m.hs)
  const stat141 = m => { const inn = m.st ? m.st.inn : m.inn, hs = m.st ? m.st.high : m.hs; return inn ? `Aufn. ${inn[0]} : ${inn[1]} · HS ${hs[0]} : ${hs[1]}` : ''; };

  function standings(t, gi) {
    const g = t.groups[gi];
    const rows = Object.fromEntries(g.players.map(p => [p, { name: p, played: 0, won: 0, lost: 0, rf: 0, ra: 0 }]));
    const ms = matches(t).filter(m => m.stage === 'G' && m.group === gi && m.status === 'done');
    for (const m of ms) for (const k of [0, 1]) {
      const r = rows[m.p[k]]; r.played++; r.rf += m.score[k]; r.ra += m.score[1 - k];
      if (m.winner === k) r.won++; else r.lost++;
    }
    const list = Object.values(rows).map(r => Object.assign(r, { diff: r.rf - r.ra }));
    list.sort((a, b) => b.won - a.won || b.diff - a.diff || b.rf - a.rf || a.name.localeCompare(b.name));
    for (let i = 0; i < list.length - 1; i++) {
      const same = list.filter(r => r.won === list[i].won);
      if (same.length === 2 && list[i + 1].won === list[i].won) {
        const m = ms.find(x => x.p.includes(list[i].name) && x.p.includes(list[i + 1].name));
        if (m && m.p[m.winner] === list[i + 1].name) { [list[i], list[i + 1]] = [list[i + 1], list[i]]; }
        i++;
      }
    }
    return list;
  }

  function renderTables(t, { admin = false } = {}) {
    let h = '';
    for (let nr = 1; nr <= t.tables; nr++) {
      const m = atTable(t, nr), blocked = (t.blocked || []).includes(nr);
      const cls = m ? m.status : blocked ? 'blocked' : '';
      const s = m ? `${esc(m.label)}${m.disc && m.race == null ? ' · ' + discName(m.disc) : ''} · ${({ called: 'aufgerufen', live: 'läuft', confirm: 'Ergebnis wird bestätigt' })[m.status]}` : blocked ? 'gesperrt' : 'frei';
      h += `<div class="tcard ${cls}"><div class="h">Tisch ${nr}<span class="dot"></span></div><div class="s">${s}</div>`;
      if (m) h += `<div class="vs"><span>${esc(m.p[0])}</span><b>${m.score[0]}</b><span>${esc(m.p[1])}</span><b>${m.score[1]}</b></div>`;
      if (admin) {
        h += '<div class="acts">';
        if (m) h += `<button class="btn ghost small" data-act="resultForm" data-id="${m.id}">Ergebnis eintragen</button><button class="btn ghost small" data-act="recall" data-id="${m.id}">Vom Tisch nehmen</button>`;
        h += `<button class="btn ghost small" data-act="block" data-table="${nr}">${blocked ? 'Freigeben' : 'Sperren'}</button></div>`;
      }
      h += '</div>';
    }
    return `<div class="tables">${h}</div>`;
  }

  // Wie engine.qualify: Wer wird mit den besten Dritten (Vierten …) aufgefüllt? (Anteil Siege, Diff, Racks je Spiel)
  const per = (x, r) => (r.played ? x / r.played : 0);
  const crossCmp = (a, b) => per(b.won, b) - per(a.won, a) || per(b.diff, b) - per(a.diff, a) || per(b.rf, b) - per(a.rf, a) || a.name.localeCompare(b.name);
  function fillPools(t, tables) {
    const adv = t.groupCfg.advance;
    let n = 0; tables.forEach(r => { n += Math.min(adv, r.length); });
    let size = 1; while (size < n) size *= 2;
    let need = t.groupCfg.fill ? size - n : 0;
    const pools = [];
    for (let place = adv; need > 0; place++) {
      const list = tables.map((rows, g) => rows[place] && Object.assign({ g }, rows[place])).filter(Boolean).sort(crossCmp);
      if (!list.length) break;
      const take = Math.min(need, list.length); pools.push({ place, list, take }); need -= take;
    }
    return { pools, size, n };
  }
  const placeName = p => ['Ersten', 'Zweiten', 'Dritten', 'Vierten', 'Fünften', 'Sechsten'][p] || (p + 1) + '.';
  function renderGroups(t) {
    if (!t.groups || !t.groups.length) return '';
    const adv = t.groupCfg.advance;
    const tables = t.groups.map((_, gi) => standings(t, gi));
    const F = fillPools(t, tables), extra = new Set();
    F.pools.forEach(p => p.list.slice(0, p.take).forEach(r => extra.add(r.name)));
    const koName = { 2: 'Finale', 4: 'Halbfinale', 8: 'Viertelfinale', 16: 'Achtelfinale' }[F.size] || 'K.-o.-Runde';
    const best = F.pools.map(p => `<div class="box best"><div class="h2" style="font-size:22px">Beste ${placeName(p.place)}</div>
        <p class="meta" style="margin:0 0 6px">${p.take} von ${p.list.length} kommen ins ${esc(koName)}${p.take < p.list.length ? '' : ' (alle)'}. Reihenfolge: Siege, Differenz, Racks (je Spiel).</p>
        <table class="st"><thead><tr><th>#</th><th>Spieler</th><th>Gr.</th><th>Sp</th><th>S</th><th>Diff</th></tr></thead><tbody>
        ${p.list.map((r, i) => `<tr class="${i < p.take ? 'q' : ''}"><td>${i + 1}</td><td>${esc(r.name)}</td><td>${esc(t.groups[r.g].name.replace('Gruppe ', ''))}</td><td>${r.played}</td><td><b>${r.won}</b></td><td>${r.diff > 0 ? '+' : ''}${r.diff}</td></tr>`).join('')}
        </tbody></table></div>`).join('');
    return `<div class="groups">${t.groups.map((g, gi) => {
      const rows = tables[gi];
      const gms = matches(t).filter(m => m.stage === 'G' && m.group === gi).sort((a, b) => a.prio - b.prio || a.idx - b.idx);
      return `<div class="box"><div class="h2" style="font-size:22px">${esc(g.name)}</div>
        <table class="st"><thead><tr><th>#</th><th>Spieler</th><th>Sp</th><th>S</th><th>N</th><th>${t.disc === '14.1' ? 'Punkte' : 'Racks'}</th><th>Diff</th></tr></thead><tbody>
        ${rows.map((r, i) => `<tr class="${i < adv ? 'q' : extra.has(r.name) ? 'q x' : ''}"><td>${i + 1}</td><td>${esc(r.name)}</td><td>${r.played}</td><td><b>${r.won}</b></td><td>${r.lost}</td><td>${r.rf}:${r.ra}</td><td>${r.diff > 0 ? '+' : ''}${r.diff}</td></tr>`).join('')}
        </tbody></table>
        <div class="gmatches">${gms.map(m => `<div class="gm ${m.status === 'done' ? 'done' : ''}"><span class="a ${m.status === 'done' && m.winner === 0 ? 'w' : ''}">${esc(m.p[0])}</span><b>${m.status === 'pending' || m.status === 'ready' || m.status === 'called' ? (m.status === 'called' ? 'T' + m.table : '–') : m.score[0] + ':' + m.score[1]}</b><span class="${m.status === 'done' && m.winner === 1 ? 'w' : ''}">${esc(m.p[1])}</span></div>`).join('')}</div>
      </div>`;
    }).join('')}${best}</div>`;
  }

  function matchCard(m, admin) {
    const cls = (['live', 'called', 'confirm'].includes(m.status) ? m.status : '') + (m.bye ? ' bye' : '');
    const showScore = ['live', 'confirm', 'done'].includes(m.status);
    const pl = k => `<div class="pl ${m.status === 'done' ? (m.winner === k ? 'w' : 'l') : ''}"><span>${esc(name(m.p[k]))}</span><b>${showScore ? m.score[k] : ''}</b></div>`;
    const canEdit = admin && ['ready', 'called', 'live', 'confirm'].includes(m.status);
    const s141 = showScore ? stat141(m) : '';
    return `<div class="mc ${cls}" ${canEdit ? `data-act="resultForm" data-id="${m.id}" style="cursor:pointer" title="Ergebnis eintragen"` : ''}>${pl(0)}${pl(1)}<div class="st">${statusText(m)}${m.disc && m.race == null ? ' · ' + discName(m.disc) : ''}${s141 ? ' · ' + s141 : ''}</div></div>`;
  }

  // Sudden Death: Tabelle mit Leben statt Turnierbaum
  function renderLives(t) {
    const ms = matches(t), L = t.lives || 3;
    const row = p => {
      const own = ms.filter(m => m.p.includes(p)), done = own.filter(m => m.status === 'done');
      const wins = done.filter(m => m.p[m.winner] === p).length;
      const at = own.find(m => ACTIVE.includes(m.status)), wait = own.find(m => m.status === 'ready');
      return { p, life: t.life[p], games: done.length, wins, at, wait };
    };
    const out = (t.out || []).slice().reverse(), n = t.players.length;
    const alive = t.players.filter(p => t.life[p] > 0).map(row).sort((a, b) => b.life - a.life || b.wins - a.wins || a.games - b.games);
    const rows = alive.map((r, i) => ({ r, place: t.champion ? 1 : null })).concat(out.map((p, i) => ({ r: row(p), place: n - (t.out.length - 1 - i) })));
    rows.forEach(x => { if (x.place == null) x.place = ''; });
    const hearts = l => Array.from({ length: L }, (_, i) => `<i class="hl ${i < l ? 'on' : ''}">♥</i>`).join('');
    const status = r => r.life <= 0 ? 'ausgeschieden' : t.champion ? 'Sieger' : r.at ? `spielt an Tisch ${r.at.table}` : r.wait ? 'wartet auf Tisch' : 'wartet auf Gegner';
    return `<div class="box"><div class="lbl" style="margin-bottom:6px">Noch im Spiel: ${alive.length} von ${n} · jede Niederlage kostet ein Leben</div>
      <table class="st lives"><thead><tr><th>Pl.</th><th>Spieler</th><th>Leben</th><th>Sp</th><th>S</th><th>Status</th></tr></thead><tbody>
      ${rows.map(({ r, place }) => `<tr class="${r.life <= 0 ? 'outp' : ''}"><td>${place ? place + '.' : ''}</td><td><b>${esc(r.p)}</b></td><td class="hearts">${hearts(r.life)}</td><td>${r.games}</td><td>${r.wins}</td><td>${status(r)}</td></tr>`).join('')}
      </tbody></table></div>`;
  }

  function renderBracket(t, { admin = false } = {}) {
    if (t.mode === 'sudden') return renderLives(t);
    const ms = matches(t).filter(m => m.stage !== 'G');
    if (!ms.length) return '<p class="empty">Die K.-o.-Runde wird ausgelost, sobald alle Gruppenspiele beendet sind.</p>';
    const sec = (stage, title) => {
      const list = ms.filter(m => m.stage === stage);
      if (!list.length) return '';
      const labels = [...new Set(list.sort((a, b) => a.prio - b.prio || a.idx - b.idx).map(m => m.label))];
      const cols = labels.map(l => {
        const col = list.filter(m => m.label === l).sort((a, b) => a.idx - b.idx);
        const visible = col.filter(m => !m.skip && !(m.bye && m.p.every(p => p === BYE || p == null)));
        return `<div class="round"><h4>${esc(l)}</h4><div class="rcol">${visible.map(m => matchCard(m, admin)).join('')}</div></div>`;
      }).join('');
      return `<div class="bsec">${title ? `<h3>${title}</h3>` : ''}<div class="bracket">${cols}</div></div>`;
    };
    if (t.mode === 'double') return sec('W', 'Gewinnerseite') + sec('L', 'Verliererseite') + sec('K', 'Letzte 8 · K.-o.');
    if (t.mode === 'double2') return sec('W', 'Gewinnerseite') + sec('L', 'Verliererseite') + sec('K', 'Finale');
    return sec('K', t.mode === 'groups' ? 'K.-o.-Runde' : '');
  }

  // Adressen der Seiten (in der Demo auf GitHub Pages sind es .html-Dateien)
  function link(path) {
    if (!window.PBC_DEMO) return location.origin + path;
    const [p, q] = path.split('?');
    const lg = p.match(/^\/liga\/(\w+)$/); // eigene Ligaseite je Mannschaft: /liga/2 → liga.html?m=2
    if (lg) return new URL('liga.html?m=' + lg[1] + (q ? '&' + q : ''), location.href).href;
    const map = { '/': 'index.html', '/leitung': 'leitung.html', '/tisch': 'tisch.html', '/overlay': 'overlay.html', '/anmeldung': 'anmeldung.html', '/monitor': 'monitor.html', '/live': 'live.html', '/spielbericht': 'spielbericht.html', '/bogen141': 'bogen141.html', '/liga': 'liga.html', '/tv': 'tv.html', '/tafel/': '../' };
    return new URL((map[p] || p.replace(/^\//, '')) + (q ? '?' + q : ''), location.href).href;
  }

  return {
    clockLeft, skew: () => skew, BYE, ACTIVE, queueOrder, ligaDays, ligaTotals, findAt, connect, link, demo: !!window.PBC_DEMO, send, esc, discName, modeName, raceFor, stat141, name, matches, atTable, metaLine, standings,
    renderTables, renderGroups, renderBracket,
    onState(h) { handlers.push(h); if (st) h(st); },
    onConnection(h) { connHandlers.push(h); },
    get state() { return st; },
    // Gespeichert wird auf dem Gerät (localStorage) oder nur bis zum Schließen des Browsers (sessionStorage)
    store: {
      get(k) { try { return localStorage.getItem('pbc-' + k) || sessionStorage.getItem('pbc-' + k); } catch { return null; } },
      set(k, v) { try { localStorage.setItem('pbc-' + k, v); } catch { /* privat */ } },
      // stay: auf dem Gerät angemeldet bleiben (sonst nur bis der Browser geschlossen wird)
      keep(k, v, stay) { try { (stay ? localStorage : sessionStorage).setItem('pbc-' + k, v); (stay ? sessionStorage : localStorage).removeItem('pbc-' + k); } catch { /* privat */ } },
      // dort weiterspeichern, wo der Wert schon liegt
      put(k, v) { try { (sessionStorage.getItem('pbc-' + k) != null ? sessionStorage : localStorage).setItem('pbc-' + k, v); } catch { /* privat */ } },
      del(k) { try { localStorage.removeItem('pbc-' + k); sessionStorage.removeItem('pbc-' + k); } catch { /* privat */ } },
    },
  };
})();

// Zurück zur Turnierleitung (PC im Vereinsheim): Wer von /leitung kommt, findet auf jeder Seite
// „← Leitung“. Mit Kopfleiste steht der Knopf dort, sonst (Bögen, Spielbericht) unten rechts und blendet
// sich aus, solange die Maus ruht. Nie auf den Ligaseiten, Tisch-Tablets, OBS-Overlay, TV, Monitoren und der öffentlichen Anmeldung.
(function () {
  const p = location.pathname, is = n => new RegExp('/' + n + '(\\.html)?$').test(p);
  let url = '';
  try {
    if (is('leitung')) { sessionStorage.setItem('pbc-leitUrl', location.origin + location.pathname); return; }
    if (['tisch', 'overlay', 'tv', 'monitor', 'anmeldung', 'liga'].some(is) || /\/liga\/\w+$/.test(p)) return; // Ligaseiten gehören nicht zur Leitung
    url = sessionStorage.getItem('pbc-leitUrl') || '';
    const ref = document.referrer ? new URL(document.referrer) : null;
    if (!url && ref && ref.origin === location.origin && /\/leitung(\.html)?$/.test(ref.pathname)) url = ref.origin + ref.pathname;
    if (url) sessionStorage.setItem('pbc-leitUrl', url);
  } catch { /* privat */ }
  if (!url) return;
  const put = () => {
    const st = document.createElement('style');
    st.textContent = '.backleit{display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:99px;font:600 14px/1 Barlow,system-ui,sans-serif;text-decoration:none;white-space:nowrap;background:rgba(255,255,255,.16);color:#fff;border:1px solid rgba(255,255,255,.28)}.backleit:hover{background:rgba(255,255,255,.28)}'
      + '.backleit.float{position:fixed;right:16px;bottom:16px;z-index:9999;background:#1d6fc4;border-color:#1d6fc4;padding:10px 18px;font-size:16px;box-shadow:0 4px 18px rgba(0,0,0,.4);transition:opacity .4s}.backleit.float.hide{opacity:0;pointer-events:none}';
    document.head.appendChild(st);
    const a = document.createElement('a');
    a.className = 'backleit'; a.href = url; a.textContent = '← Leitung'; a.title = 'Zurück zur Turnierleitung';
    const bar = document.querySelector('.topbar');
    if (bar) { const c = bar.querySelector('#conn,.conn'); c ? bar.insertBefore(a, c) : bar.appendChild(a); return; }
    a.classList.add('float'); document.body.appendChild(a);
    let t; const show = () => { a.classList.remove('hide'); clearTimeout(t); t = setTimeout(() => a.classList.add('hide'), 6000); };
    ['mousemove', 'touchstart', 'keydown'].forEach(e => addEventListener(e, show, { passive: true })); show();
  };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', put) : put();
})();
