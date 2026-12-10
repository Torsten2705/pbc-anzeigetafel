(function(){var module={exports:{}},exports=module.exports;
'use strict';
// Turnierlogik: Auslosung, Turnierbaum (K.-o., Doppel-K.-o. bis zu den letzten 8 oder bis zum Finale,
// Gruppen mit anschließender K.-o.-Runde), Tabellen und Tischzuteilung.
// Reine Funktionen auf einem JSON-Objekt, damit der Zustand einfach gespeichert werden kann.

const BYE = '__FREILOS__';

function shuffle(a, rnd = Math.random) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const pow2 = n => { let s = 1; while (s < n) s *= 2; return s; };

// Setzpositionen 1,16,8,9,4,13,... damit Freilose gleichmäßig verteilt sind
function seedOrder(size) {
  let arr = [1];
  while (arr.length < size) {
    const n = arr.length * 2, next = [];
    for (const s of arr) next.push(s, n + 1 - s);
    arr = next;
  }
  return arr;
}

const koRoundName = remaining => ({ 2: 'Finale', 4: 'Halbfinale', 8: 'Viertelfinale', 16: 'Achtelfinale' }[remaining] || `Runde der letzten ${remaining}`);

function newMatch(t, m) {
  const id = 'm' + (++t.seq);
  t.matches[id] = Object.assign({
    id, p: [null, null], src: [null, null], score: [0, 0], status: 'pending',
    table: null, winner: null, breaker: null, rack: 1, confirm: [false, false], prio: 0, idx: 0,
  }, m);
  return id;
}

// Einfacher K.-o.-Baum aus einer Liste von Startplätzen (Spielername, BYE oder Quelle {m,r}).
function buildKo(t, entries, { stage = 'K', prioBase = 1000, labelPrefix = '' } = {}) {
  let cur = [], first;
  for (let i = 0; i < entries.length; i += 2) {
    const id = newMatch(t, { stage, label: labelPrefix + koRoundName(entries.length), prio: prioBase, idx: i / 2 });
    [entries[i], entries[i + 1]].forEach((e, k) => {
      if (e && typeof e === 'object') t.matches[id].src[k] = e; else t.matches[id].p[k] = e;
    });
    cur.push(id);
  }
  first = cur.slice();
  let round = 1;
  while (cur.length > 1) {
    const next = [];
    for (let i = 0; i < cur.length; i += 2) {
      const id = newMatch(t, { stage, label: labelPrefix + koRoundName(cur.length), prio: prioBase + round, idx: i / 2 });
      t.matches[id].src = [{ m: cur[i], r: 'W' }, { m: cur[i + 1], r: 'W' }];
      next.push(id);
    }
    cur = next; round++;
  }
  t.finalId = cur[0];
  return first;
}

function seededEntries(seeds, size) {
  return seedOrder(size).map(s => (s <= seeds.length ? seeds[s - 1] : BYE));
}

// Doppel-K.-o.: full = false → bis 8 Spieler übrig sind (4 ohne Niederlage, 4 aus der Verliererrunde), danach K.-o.
// full = true → bis zum Schluss: Sieger der Gewinnerrunde gegen Sieger der Verliererrunde im Finale.
// Verliert der Spieler aus der Gewinnerrunde das Finale (erste Niederlage), gibt es ein Entscheidungsspiel.
function buildDoubleTo8(t, players) { return buildDouble(t, players, false); }
function buildDouble(t, players, full, preset) {
  const size = full ? Math.max(4, pow2(players.length)) : Math.max(16, pow2(players.length));
  const k = Math.log2(size);
  const entries = preset || seededEntries(players, size);
  let prio = 1;
  // Gewinnerrunde 1
  let wb = [];
  for (let i = 0; i < size / 2; i++) {
    const id = newMatch(t, { stage: 'W', label: 'Gewinnerrunde 1', prio, idx: i });
    t.matches[id].p = [entries[2 * i], entries[2 * i + 1]];
    wb.push(id);
  }
  // Verliererrunde 1: Verlierer aus Gewinnerrunde 1
  prio++;
  let lb = [];
  for (let i = 0; i < wb.length; i += 2) {
    const id = newMatch(t, { stage: 'L', label: 'Verliererrunde 1', prio, idx: i / 2 });
    t.matches[id].src = [{ m: wb[i], r: 'L' }, { m: wb[i + 1], r: 'L' }];
    lb.push(id);
  }
  let lbRound = 1;
  const last = full ? k : k - 2;
  for (let w = 2; w <= last; w++) {
    prio++;
    const nwb = [];
    for (let i = 0; i < wb.length; i += 2) {
      const id = newMatch(t, { stage: 'W', label: full && w === k ? 'Finale Gewinnerrunde' : 'Gewinnerrunde ' + w, prio, idx: i / 2 });
      t.matches[id].src = [{ m: wb[i], r: 'W' }, { m: wb[i + 1], r: 'W' }];
      nwb.push(id);
    }
    wb = nwb;
    // Einstiegsrunde: Überlebende der Verliererrunde gegen neue Verlierer (umgekehrte Reihenfolge gegen Wiederholungen)
    prio++; lbRound++;
    const drop = [];
    const losers = (w % 2 === 0) ? wb.slice().reverse() : wb.slice();
    for (let i = 0; i < lb.length; i++) {
      const id = newMatch(t, { stage: 'L', label: full && w === k ? 'Finale Verliererrunde' : 'Verliererrunde ' + lbRound, prio, idx: i });
      t.matches[id].src = [{ m: lb[i], r: 'W' }, { m: losers[i], r: 'L' }];
      drop.push(id);
    }
    lb = drop;
    if (w < last) {
      prio++; lbRound++;
      const cons = [];
      for (let i = 0; i < lb.length; i += 2) {
        const id = newMatch(t, { stage: 'L', label: 'Verliererrunde ' + lbRound, prio, idx: i / 2 });
        t.matches[id].src = [{ m: lb[i], r: 'W' }, { m: lb[i + 1], r: 'W' }];
        cons.push(id);
      }
      lb = cons;
    }
  }
  if (full) {
    const fin = newMatch(t, { stage: 'K', label: 'Finale', prio: prio + 1, idx: 0 });
    t.matches[fin].src = [{ m: wb[0], r: 'W' }, { m: lb[0], r: 'W' }];
    const re = newMatch(t, { stage: 'K', label: 'Finale · Entscheidungsspiel', prio: prio + 2, idx: 0, resetOf: fin });
    t.finalId = re;
    return;
  }
  // Letzte 8: je ein Spieler aus der Gewinnerrunde gegen einen aus der Verliererrunde
  const ko = [];
  for (let i = 0; i < 4; i++) ko.push({ m: wb[i], r: 'W' }, { m: lb[3 - i], r: 'W' });
  // Viertelfinale erst paaren, wenn alle 8 feststehen: keine Wiederholung eines früheren Spiels (siehe pairQf)
  t.qf = buildKo(t, ko, { prioBase: 100 });
}

// Haben a und b in diesem Turnier schon gegeneinander gespielt?
const met = (t, a, b) => a !== BYE && b !== BYE && Object.values(t.matches).some(m => m.status === 'done' && !m.bye && m.p.includes(a) && m.p.includes(b));
// Viertelfinale (Doppel-K.-o. bis zu den letzten 8): Die 4 aus der Gewinnerrunde bekommen je einen aus der
// Verliererrunde. Unter allen 24 Zuordnungen die mit den wenigsten Wiederholungen, bei Gleichstand die
// geplante (bzw. die mit den wenigsten Änderungen). Rein aus dem Zustand berechnet, also überall gleich.
function pairQf(t) {
  if (!t.qf || t.qfPaired) return false;
  if (t.qfAny) return pairQfAny(t);
  const Q = t.qf.map(id => t.matches[id]);
  if (Q.some(m => m.p[0] != null || m.p[1] != null)) { t.qfPaired = true; return false; } // schon gefüllt (alter Stand)
  const src = Q.map(m => m.src.slice());
  if (!src.flat().every(s => t.matches[s.m].status === 'done')) return false;
  const who = s => { const f = t.matches[s.m]; return s.r === 'W' ? f.p[f.winner] : f.p[1 - f.winner]; };
  const W = src.map(x => x[0]), L = src.map(x => x[1]);
  let best = null;
  const perm = (arr, k = 0) => {
    if (k === arr.length) {
      const rep = arr.reduce((n, j, i) => n + (met(t, who(W[i]), who(L[j])) ? 1 : 0), 0);
      const moved = arr.reduce((n, j, i) => n + (j !== i ? 1 : 0), 0);
      if (!best || rep < best.rep || (rep === best.rep && moved < best.moved)) best = { rep, moved, arr: arr.slice() };
      return;
    }
    for (let i = k; i < arr.length; i++) { [arr[k], arr[i]] = [arr[i], arr[k]]; perm(arr, k + 1); [arr[k], arr[i]] = [arr[i], arr[k]]; }
  };
  perm([0, 1, 2, 3]);
  Q.forEach((m, i) => { m.src = [W[i], L[best.arr[i]]]; });
  t.qfPaired = true;
  return true;
}

// Viertelfinale nach Gruppen: Sobald alle 8 feststehen, so paaren, dass niemand auf einen früheren Gegner
// (z. B. aus der eigenen Gruppe) trifft. Unter allen Aufteilungen die mit den wenigsten Wiederholungen,
// dann die mit den wenigsten Änderungen am geplanten Baum. Freilose bleiben, wo sie sind.
function pairQfAny(t) {
  const Q = t.qf.map(id => t.matches[id]);
  const E = [];
  for (const m of Q) for (const k of [0, 1]) {
    if (m.p[k] != null) E.push({ name: m.p[k], fixed: true });
    else if (m.src[k]) {
      const f = t.matches[m.src[k].m];
      if (f.status !== 'done') return false;
      E.push({ name: m.src[k].r === 'W' ? f.p[f.winner] : f.p[1 - f.winner], src: m.src[k] });
    } else return false;
  }
  const n = E.length, M = E.map(a => E.map(b => met(t, a.name, b.name)));
  let best = null;
  const cur = [], used = new Array(n).fill(false);
  const go = () => {
    if (cur.length === n) {
      let rep = 0, moved = 0;
      for (let s = 0; s < n; s += 2) rep += M[cur[s]][cur[s + 1]] ? 1 : 0;
      for (let s = 0; s < n; s++) { if ((cur[s] >> 1) !== (s >> 1)) moved += E[cur[s]].name === BYE ? 99 : 1; }
      if (!best || rep < best.rep || (rep === best.rep && moved < best.moved)) best = { rep, moved, arr: cur.slice() };
      return;
    }
    for (let i = 0; i < n; i++) {
      if (used[i]) continue;
      if (cur.length % 2 === 1 && i < cur[cur.length - 1]) continue; // Paar (a,b) = (b,a): nur einmal prüfen
      used[i] = true; cur.push(i); go(); cur.pop(); used[i] = false;
    }
  };
  go();
  Q.forEach((m, i) => [0, 1].forEach(k => {
    const e = E[best.arr[2 * i + k]];
    if (e.src) { m.src[k] = e.src; m.p[k] = null; } else { m.src[k] = null; m.p[k] = e.name; }
  }));
  t.qfPaired = true;
  return true;
}

// Gruppen: Jeder gegen jeden (Rundenplan nach dem Kreisverfahren)
function roundRobin(players) {
  const list = players.slice();
  if (list.length % 2) list.push(null);
  const n = list.length, rounds = [];
  for (let r = 0; r < n - 1; r++) {
    const pairs = [];
    for (let i = 0; i < n / 2; i++) {
      const a = list[i], b = list[n - 1 - i];
      if (a != null && b != null) pairs.push(r % 2 ? [b, a] : [a, b]);
    }
    rounds.push(pairs);
    list.splice(1, 0, list.pop());
  }
  return rounds;
}

function buildGroups(t, players, preset) {
  const G = preset ? preset.length : Math.max(1, Math.min(t.groupCfg.groups, Math.floor(players.length / 2)));
  t.groups = Array.from({ length: G }, (_, g) => ({ name: 'Gruppe ' + String.fromCharCode(65 + g), players: preset ? preset[g].slice() : [] }));
  if (!preset) players.forEach((p, i) => {
    const row = Math.floor(i / G), col = i % G;
    t.groups[row % 2 ? G - 1 - col : col].players.push(p);
  });
  t.groups.forEach((g, gi) => {
    roundRobin(g.players).forEach((pairs, r) => pairs.forEach((pr, i) => {
      const id = newMatch(t, { stage: 'G', group: gi, label: g.name, prio: r + 1, idx: gi * 100 + i });
      t.matches[id].p = pr.slice();
    }));
  });
}

function standings(t, gi) {
  const g = t.groups[gi];
  const rows = Object.fromEntries(g.players.map(p => [p, { name: p, played: 0, won: 0, lost: 0, rf: 0, ra: 0 }]));
  const ms = Object.values(t.matches).filter(m => m.stage === 'G' && m.group === gi && m.status === 'done');
  for (const m of ms) {
    for (const k of [0, 1]) {
      const r = rows[m.p[k]];
      r.played++; r.rf += m.score[k]; r.ra += m.score[1 - k];
      if (m.winner === k) r.won++; else r.lost++;
    }
  }
  const h2h = (a, b) => {
    const m = ms.find(x => x.p.includes(a) && x.p.includes(b));
    return m ? (m.p[m.winner] === a ? -1 : 1) : 0;
  };
  const list = Object.values(rows).map(r => Object.assign(r, { diff: r.rf - r.ra }));
  list.sort((a, b) => b.won - a.won || b.diff - a.diff || b.rf - a.rf || a.name.localeCompare(b.name));
  // Bei genau zwei Punktgleichen entscheidet der direkte Vergleich
  for (let i = 0; i < list.length - 1; i++) {
    const same = list.filter(r => r.won === list[i].won);
    if (same.length === 2 && list[i + 1].won === list[i].won && h2h(list[i].name, list[i + 1].name) > 0) {
      [list[i], list[i + 1]] = [list[i + 1], list[i]];
      i++;
    }
  }
  const total = g.players.length * (g.players.length - 1) / 2;
  return { rows: list, complete: ms.length === total };
}

// Vergleich über Gruppen hinweg (z. B. „beste Dritte“): Anteil Siege, dann Differenz und gewonnene
// Racks je Spiel. Bei gleich großen Gruppen ist das dieselbe Reihenfolge wie Siege, Diff, Racks.
const per = (x, r) => (r.played ? x / r.played : 0);
const crossCmp = (a, b) => per(b.won, b) - per(a.won, a) || per(b.diff, b) - per(a.diff, a) || per(b.rf, b) - per(a.rf, a) || a.name.localeCompare(b.name);

// Wer kommt in die K.-o.-Runde? Die ersten „advance“ jeder Gruppe; mit groupCfg.fill wird bis zur
// nächsten Feldgröße (4, 8, 16, 32 …) mit den besten Dritten (bei Bedarf Vierten …) aufgefüllt.
// pools: je Platz ab „advance“ die Rangliste über alle Gruppen (für die Anzeige „Beste Dritte“).
function qualify(t, tables) {
  const adv = t.groupCfg.advance, G = t.groups.length;
  tables = tables || t.groups.map((_, gi) => standings(t, gi).rows);
  const tiers = [];
  for (let place = 0; place < adv; place++) {
    tiers.push(tables.map((rows, g) => rows[place] && Object.assign({}, rows[place], { g, place })).filter(Boolean).sort(crossCmp));
  }
  const n = tiers.reduce((a, x) => a + x.length, 0), size = pow2(n);
  let need = t.groupCfg.fill ? size - n : 0;
  const pools = [], extra = [];
  for (let place = adv; need > 0; place++) {
    const pool = tables.map((rows, g) => rows[place] && Object.assign({}, rows[place], { g, place })).filter(Boolean).sort(crossCmp);
    if (!pool.length) break;
    const take = pool.slice(0, need);
    pools.push({ place, list: pool, take: take.length });
    extra.push(...take); need -= take.length;
  }
  if (extra.length) tiers.push(extra);
  return { tiers, size, direct: n, extra: extra.length, pools };
}

function startKoAfterGroups(t) {
  const adv = t.groupCfg.advance, G = t.groups.length;
  const tables = t.groups.map((_, gi) => standings(t, gi).rows);
  const Q = qualify(t, tables), size = Q.size;
  let seeds;
  if (!Q.extra && adv === 2 && G >= 2 && size === 2 * G) {
    // Kreuzspiele: Gruppensieger gegen Zweite einer anderen Gruppe (A1–B2, B1–A2, ...)
    seeds = new Array(size);
    for (let g = 0; g < G; g++) {
      seeds[g] = tables[g][0].name;
      const partner = (g ^ 1) < G ? (g ^ 1) : g;
      seeds[size - 1 - g] = tables[partner][1].name;
    }
  } else {
    // Setzliste: alle Gruppensieger nach Leistung, dann die Zweiten …, dann die Aufgefüllten.
    // So spielen die besten Sieger gegen die Aufgefüllten (oder haben Freilos), Zweite gegen Zweite.
    const list = Q.tiers.flatMap((tier, ti) => tier.map(x => ({ name: x.name, g: x.g, tier: ti })));
    // Erste Runde: Seed s gegen Seed size+1-s. Spieler derselben Gruppe möglichst nicht gleich gegeneinander:
    // dann den schwächeren mit einem anderen aus derselben Stufe tauschen.
    const opp = i => size - 1 - i;
    const clash = i => { const j = opp(i); return j < list.length && i < list.length && list[i].g === list[j].g; };
    for (let i = 0; i < list.length; i++) {
      if (i >= opp(i) || !clash(i)) continue;
      const j = opp(i);
      for (let k = list.length - 1; k >= 0; k--) {
        if (k === i || k === j || list[k].tier !== list[j].tier) continue;
        [list[j], list[k]] = [list[k], list[j]];
        if (!clash(i) && !clash(k) && !clash(opp(k))) break;
        [list[j], list[k]] = [list[k], list[j]];
      }
    }
    seeds = list.map(x => x.name);
  }
  buildKo(t, seededEntries(seeds, size), { prioBase: 1000 });
  // Viertelfinale: niemand gegen einen früheren Gegner (siehe pairQfAny)
  const qf = Object.values(t.matches).filter(m => m.stage === 'K' && m.label === 'Viertelfinale').sort((a, b) => a.idx - b.idx);
  if (qf.length === 4) { t.qf = qf.map(m => m.id); t.qfAny = true; t.qfPaired = false; }
  t.stage = 'ko';
}

// Ergebnisse weiterreichen, Freilose auflösen, spielbereite Spiele markieren
function resolve(t) {
  let changed = true;
  while (changed) {
    changed = false;
    if (pairQf(t)) changed = true;
    for (const m of Object.values(t.matches)) {
      if (m.status !== 'pending') continue;
      if (t.qf && !t.qfPaired && t.qf.includes(m.id)) continue; // Viertelfinale wartet, bis alle 8 feststehen
      if (m.resetOf) { // Doppel-K.-o. bis zum Schluss: nur nötig, wenn der Spieler aus der Gewinnerrunde das Finale verliert
        const f = t.matches[m.resetOf];
        if (f.status !== 'done') continue;
        m.p = f.p.slice();
        if (f.winner === 0) { m.winner = 0; m.status = 'done'; m.skip = true; } else m.status = 'ready';
        changed = true; continue;
      }
      for (const k of [0, 1]) {
        const s = m.src[k];
        if (m.p[k] == null && s) {
          const f = t.matches[s.m];
          if (f.status === 'done') { m.p[k] = s.r === 'W' ? f.p[f.winner] : f.p[1 - f.winner]; changed = true; }
        }
      }
      if (m.p[0] != null && m.p[1] != null) {
        if (m.p[0] === BYE || m.p[1] === BYE) {
          m.winner = m.p[0] === BYE ? 1 : 0; m.status = 'done'; m.bye = true;
        } else m.status = 'ready';
        changed = true;
      }
    }
  }
  if (t.stage === 'groups' && t.groups.every((_, gi) => standings(t, gi).complete)) {
    startKoAfterGroups(t);
    return resolve(t);
  }
  const fin = t.finalId && t.matches[t.finalId];
  if (fin && fin.status === 'done' && !fin.bye) { t.champion = fin.p[fin.winner]; t.stage = 'done'; }
  else if (fin && fin.status === 'done') { t.champion = fin.p[fin.winner]; t.stage = 'done'; }
}

const ACTIVE = ['called', 'live', 'confirm'];

// ---------- Sudden Death: jeder hat t.lives Leben, jede verlorene Partie kostet eins ----------
// Kein fester Plan: Wird ein Tisch frei, werden zwei freie Spieler gepaart – wer weniger gespielt hat
// (bzw. länger wartet) zuerst, als Gegner möglichst jemand, gegen den man noch nicht (oder seltener) gespielt hat.
// Alles nur aus dem Zustand berechnet (keine Zufallszahlen), damit Tablets ohne WLAN dasselbe Ergebnis rechnen.
const alive = t => t.players.filter(p => t.life[p] > 0);
function sdStats(t) {
  const st = Object.fromEntries(t.players.map(p => [p, { games: 0, last: -1, vs: {} }]));
  for (const m of Object.values(t.matches)) {
    if (m.status !== 'done' && !ACTIVE.includes(m.status) && m.status !== 'ready') continue;
    for (const k of [0, 1]) {
      const a = st[m.p[k]], b = m.p[1 - k];
      a.games++; a.vs[b] = (a.vs[b] || 0) + 1;
      if (m.status === 'done') a.last = Math.max(a.last, m.sdN || 0);
    }
  }
  return st;
}
function sdPair(t, freeTables) {
  if (t.stage === 'done') return;
  const ms = Object.values(t.matches);
  const busy = new Set(ms.filter(m => ACTIVE.includes(m.status) || m.status === 'ready').flatMap(m => m.p));
  const st = sdStats(t), order = t.players.slice(), live = alive(t);
  const vs = (a, b) => st[a].vs[b] || 0;
  // Nur gegen einen Gegner, den man bisher am seltensten hatte (unter allen, die noch im Spiel sind).
  // Ist so einer gerade am Tisch, wartet man lieber kurz, statt sofort denselben Gegner wieder zu bekommen.
  const fewest = a => Math.min(...live.filter(c => c !== a).map(c => vs(a, c)));
  const ok = (a, b) => vs(a, b) <= fewest(a) && vs(a, b) <= fewest(b);
  const idle = live.filter(p => !busy.has(p))
    .sort((a, b) => st[a].games - st[b].games || st[a].last - st[b].last || order.indexOf(a) - order.indexOf(b));
  const make = (a, b) => newMatch(t, { stage: 'S', label: 'Spiel ' + (Object.keys(t.matches).length + 1), prio: t.seq, idx: 0, p: [a, b], status: 'ready' });
  let n = freeTables, made = 0;
  const rest = idle.slice();
  for (let i = 0; i < rest.length && n > 0; i++) {
    const a = rest[i];
    const cand = rest.filter((b, j) => j > i && ok(a, b));
    if (!cand.length) continue;
    const b = cand.reduce((x, y) => (vs(a, y) < vs(a, x) ? y : x));
    rest.splice(rest.indexOf(b), 1); rest.splice(i, 1); i--;
    make(a, b); n--; made++;
  }
  // Niemand am Tisch, aber keine „neue“ Paarung möglich: dann eben den besten verfügbaren Gegner
  const running = ms.some(m => ACTIVE.includes(m.status) || m.status === 'ready');
  if (!made && !running && n > 0 && rest.length >= 2) {
    const a = rest[0], b = rest.slice(1).reduce((x, y) => (vs(a, y) < vs(a, x) ? y : x));
    make(a, b);
  }
}
function sdFinish(t, m) {
  const loser = m.p[1 - m.winner];
  t.sdCount = (t.sdCount || 0) + 1; m.sdN = t.sdCount;
  t.life[loser] = Math.max(0, t.life[loser] - 1);
  if (!t.life[loser]) t.out.push(loser); // Reihenfolge des Ausscheidens = Platzierung von hinten
  const left = alive(t);
  if (left.length === 1) { t.champion = left[0]; t.stage = 'done'; }
}
// Multiball: Wer das Ausstoßen gewinnt, wählt die Disziplin der Partie (m.disc)
const MULTI = { multi: ['8', '9', '10'], multiL: ['9', '10'] };

// Reihenfolge der Warteschlange: zurückgestellte Spiele (lp = Priorität beim Zurückstellen) stehen hinter allen,
// die damals warteten, aber vor später entstehenden Runden
// fr: von der Turnierleitung wieder aufgerufen (steht vor allen wartenden Spielen)
const qEff = m => (m.fr != null ? -1e9 + m.fr : m.lp != null ? m.lp : m.prio);
const queueOrder = (a, b) => qEff(a) - qEff(b) || (a.lp != null) - (b.lp != null) || (a.ls || 0) - (b.ls || 0) || a.idx - b.idx;
function assignTables(t) {
  if (t.stage === 'done' || t.kind === 'liga') return [];
  if (t.mode === 'sudden') {
    const act = Object.values(t.matches).filter(m => ACTIVE.includes(m.status));
    const used = new Set(act.map(m => m.table).concat(t.extraBusy || []));
    let free = 0; for (let tb = 1; tb <= t.tables; tb++) if (!used.has(tb) && !(t.blocked || []).includes(tb)) free++;
    const waiting = Object.values(t.matches).filter(m => m.status === 'ready').length;
    sdPair(t, free - waiting);
  }
  const ms = Object.values(t.matches);
  const usedTables = new Set(ms.filter(m => ACTIVE.includes(m.status)).map(m => m.table).concat(t.extraBusy || []));
  const busy = new Set(ms.filter(m => ACTIVE.includes(m.status)).flatMap(m => m.p));
  const ready = ms.filter(m => m.status === 'ready').sort(queueOrder);
  const called = [];
  for (let tb = 1; tb <= t.tables; tb++) {
    if (usedTables.has(tb) || (t.blocked || []).includes(tb)) continue;
    const m = ready.find(x => x.status === 'ready' && !busy.has(x.p[0]) && !busy.has(x.p[1]));
    if (!m) break;
    m.status = 'called'; m.table = tb; m.calledAt = Date.now(); delete m.lp; delete m.ls; delete m.fr;
    busy.add(m.p[0]); busy.add(m.p[1]);
    called.push(m.id);
  }
  return called;
}

// Startplätze der ersten Runde (K.-o. und Doppel-K.-o.), immer paarweise: Platz 0 gegen 1, 2 gegen 3 …
function slotCount(mode, n) {
  return mode === 'double' ? Math.max(16, pow2(n)) : mode === 'double2' ? Math.max(4, pow2(n)) : pow2(n);
}

// „Selbst setzen“: vorgegebene Paarungen bzw. Gruppen prüfen. Freilos = null.
function checkSeat(mode, players, seat, G) {
  const all = new Set(players), seen = new Set();
  const take = p => {
    if (!all.has(p)) throw new Error(`„${p}“ steht nicht in der Spielerliste.`);
    if (seen.has(p)) throw new Error(`„${p}“ ist doppelt gesetzt.`);
    seen.add(p);
  };
  if (mode === 'groups') {
    if (!Array.isArray(seat) || seat.length !== G || !seat.every(Array.isArray)) throw new Error('Die Gruppeneinteilung passt nicht zur Zahl der Gruppen. Bitte neu setzen.');
    seat.forEach(g => g.forEach(take));
    if (seat.some(g => g.length < 2)) throw new Error('Jede Gruppe braucht mindestens 2 Spieler.');
  } else {
    const size = slotCount(mode, players.length);
    if (!Array.isArray(seat) || seat.length !== size) throw new Error('Die gesetzten Paarungen passen nicht zur Spielerliste. Bitte neu setzen.');
    seat.forEach(p => { if (p != null) take(p); });
    for (let i = 0; i < size; i += 2) if (seat[i] == null && seat[i + 1] == null) throw new Error(`Spiel ${i / 2 + 1} hat zwei Freilose. Bitte die Freilose auf verschiedene Spiele verteilen.`);
  }
  if (seen.size !== players.length) throw new Error('Nicht alle Spieler sind gesetzt. Bitte neu setzen.');
}

function create(cfg, rnd = Math.random) {
  const players = [...new Set((cfg.players || []).map(s => String(s).trim()).filter(Boolean))];
  const mode = cfg.mode || 'ko';
  if (players.length < 2) throw new Error('Mindestens 2 Spieler eintragen.');
  if (mode === 'double' && players.length < 9) throw new Error('Doppel-K.-o. bis zu den letzten 8 braucht mindestens 9 Spieler. Bitte K.-o., Doppel-K.-o. bis zum Finale oder Gruppen wählen.');
  if (mode === 'double2' && players.length < 3) throw new Error('Doppel-K.-o. braucht mindestens 3 Spieler.');
  if (mode === 'sudden' && players.length < 3) throw new Error('Sudden Death braucht mindestens 3 Spieler.');
  if (mode === 'groups') {
    const G = cfg.groupCfg?.groups || 2;
    if (players.length < G * 2) throw new Error(`Für ${G} Gruppen braucht es mindestens ${G * 2} Spieler.`);
    if ((cfg.groupCfg?.advance || 2) * G < 2) throw new Error('Es müssen mindestens 2 Spieler weiterkommen.');
  }
  const t = {
    id: 't' + Date.now().toString(36),
    // Bei 14.1 ist „race“ das Punkteziel (z. B. 75)
    name: cfg.name || 'Turnier', disc: cfg.disc || '9', choices: MULTI[cfg.disc] || null, race: +cfg.race || (cfg.disc === '14.1' ? 75 : 5), raceKo: +cfg.raceKo || +cfg.race || (cfg.disc === '14.1' ? 75 : 5),
    brk: cfg.brk || 'alternate', clock: !!cfg.clock && !['8', '14.1'].includes(String(cfg.disc || '9')), mode, tables: +cfg.tables || 6,
    groupCfg: { groups: +(cfg.groupCfg?.groups) || 2, advance: +(cfg.groupCfg?.advance) || 2, fill: cfg.groupCfg?.fill !== false },
    players, matches: {}, seq: 0, stage: mode === 'groups' ? 'groups' : 'ko', champion: null,
    finalId: null, groups: [], blocked: [], createdAt: Date.now(), extraBusy: Array.isArray(cfg.extraBusy) ? cfg.extraBusy : [],
  };
  // Selbst gesetzt: Startplätze bzw. Gruppen wie vorgegeben, sonst Auslosung
  let seat = null;
  if (cfg.seat && mode !== 'sudden') {
    seat = mode === 'groups' ? cfg.seat.map(g => (g || []).map(s => String(s).trim()))
      : cfg.seat.map(s => (s == null || String(s).trim() === '' ? null : String(s).trim()));
    checkSeat(mode, players, seat, Math.max(1, Math.min(t.groupCfg.groups, Math.floor(players.length / 2))));
    t.seated = true;
  }
  const drawn = shuffle(players, rnd);
  const entries = seat && mode !== 'groups' ? seat.map(p => (p == null ? BYE : p)) : null;
  if (mode === 'ko') buildKo(t, entries || seededEntries(drawn, pow2(drawn.length)), { prioBase: 1 });
  else if (mode === 'double') buildDouble(t, drawn, false, entries);
  else if (mode === 'double2') buildDouble(t, drawn, true, entries);
  else if (mode === 'sudden') {
    t.players = drawn; t.stage = 'sudden'; t.raceKo = t.race;
    t.lives = Math.max(1, Math.min(9, +cfg.lives || 3));
    t.life = Object.fromEntries(drawn.map(p => [p, t.lives])); t.out = []; t.sdCount = 0;
  }
  else buildGroups(t, drawn, seat);
  resolve(t);
  assignTables(t);
  return t;
}

// Ligaspieltag: jede Partie hat eigene Disziplin (m.disc) und eigenes Ziel (m.race)
const raceFor = (t, m) => (m.race != null ? m.race : m.stage === 'G' ? t.race : t.raceKo);

// ---------- 14.1 endlos am Tisch-Tablet ----------
// Eingabe wie auf der Anzeigetafel: Wie viele Kugeln liegen jetzt noch auf dem Tisch?
// m.st hält den Spielstand mit Aufnahmen (inn) und Höchstserie (high) für die Statistik.
const is141 = (t, m) => (m && m.disc ? m.disc : t.disc) === '14.1';
const potted = (T, n) => (n <= T.table ? T.table - n : (T.table - 1) + (15 - n));
const new141 = k => ({ score: [0, 0], run: [0, 0], high: [0, 0], inn: [0, 0], fouls: [0, 0], log: [[], []], active: k, table: 15, bp: true, bf: false });
// Jede Aufnahme wird für den 14.1-Spielbericht festgehalten: [Serie +, Foulpunkte −, Summe danach]
function endInning(T, p, minus = 0) {
  T.high[p] = Math.max(T.high[p], T.run[p]);
  if (!T.log) T.log = [[], []];
  T.log[p].push([T.run[p], minus, T.score[p]]);
  T.run[p] = 0; T.inn[p]++;
}
const ballsLeft = n => { n = +n; if (!Number.isInteger(n) || n < 1 || n > 15) throw new Error('Ungültige Anzahl Kugeln.'); return n; };

// Kugeln gutschreiben. Bei 1 Kugel wird neu aufgebaut und der Spieler spielt weiter.
function pot141(T, n) {
  if (n === T.table) return 0;
  const k = potted(T, n), a = T.active;
  T.table = n === 1 ? 15 : n;
  if (k > 0) { T.bp = false; T.fouls[a] = 0; }
  T.score[a] += k; T.run[a] += k;
  return k;
}

function action141(t, m, a, race) {
  const T = m.st;
  if (a.a === 'undo' || a.a === 'fix') {
    const prev = (m.hist || []).pop();
    if (prev) { m.st = prev; m.score = prev.score.slice(); }
    m.status = 'live'; m.confirm = [false, false];
    return;
  }
  if (m.status !== 'live') return;
  if (T.bf && !['bfTake', 'bfRe'].includes(a.a)) throw new Error('Erst entscheiden: Tisch übernehmen oder neu eröffnen.');
  m.hist = (m.hist || []).concat([JSON.parse(JSON.stringify(T))]).slice(-40);
  const p = T.active;
  const win = () => { if (T.score[p] >= race) { endInning(T, p); m.status = 'confirm'; m.confirm = [false, false]; return true; } return false; };
  switch (a.a) {
    case 'pot': pot141(T, ballsLeft(a.n)); win(); break;
    case 'miss':
      if (a.n != null) { pot141(T, ballsLeft(a.n)); if (win()) break; }
      T.fouls[p] = 0; endInning(T, p); T.active = 1 - p; break;
    case 'foul':
      if (a.n != null) pot141(T, ballsLeft(a.n));
      T.score[p] -= 1; T.fouls[p]++; T.bp = false;
      if (T.fouls[p] >= 3) { T.score[p] -= 15; endInning(T, p, 16); T.fouls[p] = 0; T.table = 15; T.bp = true; } // 3. Foul in Folge: −15, neu aufbauen, gleicher Spieler eröffnet
      else { endInning(T, p, 1); T.active = 1 - p; }
      break;
    case 'bfoul':
      if (!T.bp) throw new Error('Break-Foul gibt es nur beim Eröffnungsstoß.');
      T.score[p] -= 2; endInning(T, p, 2); T.bf = true; break;
    case 'bfTake': if (!T.bf) return; T.bf = false; T.bp = false; T.active = 1 - p; break; // Gegner übernimmt den Tisch
    case 'bfRe': if (!T.bf) return; T.bf = false; T.bp = true; T.table = 15; break; // Fehlbarer eröffnet neu
    case 'swap': T.active = 1 - p; break;
    default: m.hist.pop(); throw new Error('Unbekannte Aktion.');
  }
  m.score = T.score.slice();
}

// Aktionen vom Tisch-Tablet
function tableAction(t, a) {
  const m = t.matches[a.id];
  if (!m || m.table !== +a.table || !ACTIVE.includes(m.status)) throw new Error('Dieses Spiel läuft nicht an diesem Tisch.');
  const race = raceFor(t, m);
  if (a.a === 'clock') { // Shot Clock: das Tisch-Tablet führt die Uhr, der Server merkt sich den Stand für Monitore und Stream
    if (!t.clock) throw new Error('Die Shot Clock ist für dieses Turnier ausgeschaltet.');
    if (m.status !== 'live') return;
    const c = a.clk || {}, num = (v, d) => Math.max(0, Math.min(600, Number.isFinite(+v) ? +v : d));
    m.clk = { run: !!c.run, left: num(c.left, 30), full: num(c.full, 30), brk: !!c.brk, paused: !!c.paused, pre: !!c.pre,
      ext: [0, 1].map(k => (Array.isArray(c.ext) && +c.ext[k] > 0 ? 1 : 0)), at: Date.now() };
    return;
  }
  if (is141(t, m) && !['lag', 'confirm'].includes(a.a)) return action141(t, m, a, race);
  switch (a.a) {
    case 'lag':
      if (m.status !== 'called') return;
      if (t.choices) {
        if (!t.choices.includes(String(a.disc))) throw new Error('Bitte die Disziplin wählen: ' + t.choices.map(d => d + '-Ball').join(', ') + '.');
        m.disc = String(a.disc);
      }
      m.breaker = a.k ? 1 : 0; m.status = 'live'; m.startedAt = Date.now();
      if (is141(t, m)) { m.st = new141(m.breaker); m.hist = []; m.score = [0, 0]; }
      break;
    case 'rack': {
      if (m.status !== 'live') return;
      const k = a.k ? 1 : 0;
      if (a.d > 0) {
        m.score[k]++; m.rack++;
        m.breaker = t.brk === 'winner' ? k : 1 - m.breaker;
        if (m.score[k] >= race) { m.status = 'confirm'; m.confirm = [false, false]; }
      } else if (m.score[k] > 0) { m.score[k]--; m.rack = Math.max(1, m.rack - 1); m.breaker = 1 - m.breaker; }
      break;
    }
    case 'fix':
      if (m.status !== 'confirm') return;
      { const w = m.score[0] >= race ? 0 : 1; m.score[w]--; m.rack = Math.max(1, m.rack - 1); m.breaker = 1 - m.breaker; }
      m.status = 'live'; m.confirm = [false, false]; break;
    case 'confirm':
      if (m.status !== 'confirm') return;
      m.confirm[a.k ? 1 : 0] = true;
      if (m.confirm[0] && m.confirm[1]) finish(t, m);
      break;
    default: throw new Error('Unbekannte Aktion.');
  }
}

function finish(t, m) {
  m.winner = m.score[0] > m.score[1] ? 0 : 1;
  m.status = 'done'; m.finishedAt = Date.now();
  if (t.mode === 'sudden') sdFinish(t, m);
  if (m.st) { m.inn = m.st.inn.slice(); m.hs = m.st.high.slice(); m.log = m.st.log || null; m.st = null; m.hist = []; } // 14.1-Statistik bleibt am Spiel
  resolve(t);
  assignTables(t);
}

// Aktionen der Turnierleitung
function adminAction(t, a) {
  const m = a.id && t.matches[a.id];
  switch (a.a) {
    case 'result': {
      if (!m || m.status === 'done' || m.status === 'pending' || m.bye) throw new Error('Für dieses Spiel kann kein Ergebnis eingetragen werden.');
      const s = [Math.max(0, +a.s0 | 0), Math.max(0, +a.s1 | 0)];
      if (s[0] === s[1]) throw new Error('Ein Spiel kann nicht unentschieden enden.');
      m.score = s; if (!m.table) m.table = null;
      finish(t, m); break;
    }
    case 'recall': // Spiel vom Tisch nehmen, kommt wieder in die Warteschlange
      if (!m || !ACTIVE.includes(m.status)) throw new Error('Spiel läuft nicht.');
      Object.assign(m, { status: 'ready', table: null, score: [0, 0], rack: 1, breaker: null, confirm: [false, false], st: null, hist: [] });
      if (t.choices) m.disc = null;
      assignTables(t); break;
    case 'later': { // Spieler fehlt: Spiel vom Tisch nehmen und hinter alle wartenden Spiele stellen
      if (!m || !ACTIVE.includes(m.status)) throw new Error('Spiel läuft nicht.');
      const wait = Object.values(t.matches).filter(x => x.status === 'ready' && x !== m);
      Object.assign(m, { status: 'ready', table: null, score: [0, 0], rack: 1, breaker: null, confirm: [false, false], st: null, hist: [], clk: null });
      if (t.choices) m.disc = null;
      m.lp = Math.max(m.prio, ...wait.map(qEff)); t.lseq = (t.lseq || 0) + 1; m.ls = t.lseq;
      assignTables(t); break;
    }
    case 'sooner': { // Zurückgestelltes Spiel wieder aufrufen: an die Spitze der Warteschlange
      if (!m || m.status !== 'ready') throw new Error('Das Spiel wartet nicht.');
      delete m.lp; delete m.ls; t.fseq = (t.fseq || 0) + 1; m.fr = t.fseq;
      assignTables(t); break;
    }
    case 'block': {
      const tb = +a.table;
      t.blocked = t.blocked || [];
      if (t.blocked.includes(tb)) t.blocked = t.blocked.filter(x => x !== tb); else t.blocked.push(tb);
      assignTables(t); break;
    }
    case 'tables':
      t.tables = Math.max(1, Math.min(24, +a.n || t.tables)); assignTables(t); break;
    default: throw new Error('Unbekannte Aktion.');
  }
}

module.exports = { slotCount, queueOrder, BYE, MULTI, alive, create, tableAction, adminAction, standings, qualify, assignTables, resolve, seedOrder, roundRobin, ACTIVE, raceFor };

window.PBC_ENGINE=module.exports;})();
