'use strict';
// Demo-Server im Browser (automatisch erzeugt von server/tools/build-demo.js)
(function(){
const rndHex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,'0')).join('');
const fakeCrypto={randomBytes:n=>({toString:()=>rndHex(n)}),createHash:()=>({update:s=>({digest:()=>'h'+String(s)})}),randomInt:(a,b)=>a+Math.floor(Math.random()*(b-a))};
const mods={};
const load=(src)=>{const module={exports:{}};new Function('module','exports','require','process',src)(module,module.exports,n=>mods[n]||fakeCrypto,{env:{}});return module.exports};
const E=mods['./engine']=load("'use strict';\n// Turnierlogik: Auslosung, Turnierbaum (K.-o., Doppel-K.-o. bis zu den letzten 8 oder bis zum Finale,\n// Gruppen mit anschließender K.-o.-Runde), Tabellen und Tischzuteilung.\n// Reine Funktionen auf einem JSON-Objekt, damit der Zustand einfach gespeichert werden kann.\n\nconst BYE = '__FREILOS__';\n\nfunction shuffle(a, rnd = Math.random) {\n  a = a.slice();\n  for (let i = a.length - 1; i > 0; i--) {\n    const j = Math.floor(rnd() * (i + 1));\n    [a[i], a[j]] = [a[j], a[i]];\n  }\n  return a;\n}\nconst pow2 = n => { let s = 1; while (s < n) s *= 2; return s; };\n\n// Setzpositionen 1,16,8,9,4,13,... damit Freilose gleichmäßig verteilt sind\nfunction seedOrder(size) {\n  let arr = [1];\n  while (arr.length < size) {\n    const n = arr.length * 2, next = [];\n    for (const s of arr) next.push(s, n + 1 - s);\n    arr = next;\n  }\n  return arr;\n}\n\nconst koRoundName = remaining => ({ 2: 'Finale', 4: 'Halbfinale', 8: 'Viertelfinale', 16: 'Achtelfinale' }[remaining] || `Runde der letzten ${remaining}`);\n\nfunction newMatch(t, m) {\n  const id = 'm' + (++t.seq);\n  t.matches[id] = Object.assign({\n    id, p: [null, null], src: [null, null], score: [0, 0], status: 'pending',\n    table: null, winner: null, breaker: null, rack: 1, confirm: [false, false], prio: 0, idx: 0,\n  }, m);\n  return id;\n}\n\n// Einfacher K.-o.-Baum aus einer Liste von Startplätzen (Spielername, BYE oder Quelle {m,r}).\nfunction buildKo(t, entries, { stage = 'K', prioBase = 1000, labelPrefix = '' } = {}) {\n  let cur = [], first;\n  for (let i = 0; i < entries.length; i += 2) {\n    const id = newMatch(t, { stage, label: labelPrefix + koRoundName(entries.length), prio: prioBase, idx: i / 2 });\n    [entries[i], entries[i + 1]].forEach((e, k) => {\n      if (e && typeof e === 'object') t.matches[id].src[k] = e; else t.matches[id].p[k] = e;\n    });\n    cur.push(id);\n  }\n  first = cur.slice();\n  let round = 1;\n  while (cur.length > 1) {\n    const next = [];\n    for (let i = 0; i < cur.length; i += 2) {\n      const id = newMatch(t, { stage, label: labelPrefix + koRoundName(cur.length), prio: prioBase + round, idx: i / 2 });\n      t.matches[id].src = [{ m: cur[i], r: 'W' }, { m: cur[i + 1], r: 'W' }];\n      next.push(id);\n    }\n    cur = next; round++;\n  }\n  t.finalId = cur[0];\n  return first;\n}\n\nfunction seededEntries(seeds, size) {\n  return seedOrder(size).map(s => (s <= seeds.length ? seeds[s - 1] : BYE));\n}\n\n// Doppel-K.-o.: full = false → bis 8 Spieler übrig sind (4 ohne Niederlage, 4 aus der Verliererrunde), danach K.-o.\n// full = true → bis zum Schluss: Sieger der Gewinnerrunde gegen Sieger der Verliererrunde im Finale.\n// Verliert der Spieler aus der Gewinnerrunde das Finale (erste Niederlage), gibt es ein Entscheidungsspiel.\nfunction buildDoubleTo8(t, players) { return buildDouble(t, players, false); }\nfunction buildDouble(t, players, full, preset) {\n  const size = full ? Math.max(4, pow2(players.length)) : Math.max(16, pow2(players.length));\n  const k = Math.log2(size);\n  const entries = preset || seededEntries(players, size);\n  let prio = 1;\n  // Gewinnerrunde 1\n  let wb = [];\n  for (let i = 0; i < size / 2; i++) {\n    const id = newMatch(t, { stage: 'W', label: 'Gewinnerrunde 1', prio, idx: i });\n    t.matches[id].p = [entries[2 * i], entries[2 * i + 1]];\n    wb.push(id);\n  }\n  // Verliererrunde 1: Verlierer aus Gewinnerrunde 1\n  prio++;\n  let lb = [];\n  for (let i = 0; i < wb.length; i += 2) {\n    const id = newMatch(t, { stage: 'L', label: 'Verliererrunde 1', prio, idx: i / 2 });\n    t.matches[id].src = [{ m: wb[i], r: 'L' }, { m: wb[i + 1], r: 'L' }];\n    lb.push(id);\n  }\n  let lbRound = 1;\n  const last = full ? k : k - 2;\n  for (let w = 2; w <= last; w++) {\n    prio++;\n    const nwb = [];\n    for (let i = 0; i < wb.length; i += 2) {\n      const id = newMatch(t, { stage: 'W', label: full && w === k ? 'Finale Gewinnerrunde' : 'Gewinnerrunde ' + w, prio, idx: i / 2 });\n      t.matches[id].src = [{ m: wb[i], r: 'W' }, { m: wb[i + 1], r: 'W' }];\n      nwb.push(id);\n    }\n    wb = nwb;\n    // Einstiegsrunde: Überlebende der Verliererrunde gegen neue Verlierer (umgekehrte Reihenfolge gegen Wiederholungen)\n    prio++; lbRound++;\n    const drop = [];\n    const losers = (w % 2 === 0) ? wb.slice().reverse() : wb.slice();\n    for (let i = 0; i < lb.length; i++) {\n      const id = newMatch(t, { stage: 'L', label: full && w === k ? 'Finale Verliererrunde' : 'Verliererrunde ' + lbRound, prio, idx: i });\n      t.matches[id].src = [{ m: lb[i], r: 'W' }, { m: losers[i], r: 'L' }];\n      drop.push(id);\n    }\n    lb = drop;\n    if (w < last) {\n      prio++; lbRound++;\n      const cons = [];\n      for (let i = 0; i < lb.length; i += 2) {\n        const id = newMatch(t, { stage: 'L', label: 'Verliererrunde ' + lbRound, prio, idx: i / 2 });\n        t.matches[id].src = [{ m: lb[i], r: 'W' }, { m: lb[i + 1], r: 'W' }];\n        cons.push(id);\n      }\n      lb = cons;\n    }\n  }\n  if (full) {\n    const fin = newMatch(t, { stage: 'K', label: 'Finale', prio: prio + 1, idx: 0 });\n    t.matches[fin].src = [{ m: wb[0], r: 'W' }, { m: lb[0], r: 'W' }];\n    const re = newMatch(t, { stage: 'K', label: 'Finale · Entscheidungsspiel', prio: prio + 2, idx: 0, resetOf: fin });\n    t.finalId = re;\n    return;\n  }\n  // Letzte 8: je ein Spieler aus der Gewinnerrunde gegen einen aus der Verliererrunde\n  const ko = [];\n  for (let i = 0; i < 4; i++) ko.push({ m: wb[i], r: 'W' }, { m: lb[3 - i], r: 'W' });\n  // Viertelfinale erst paaren, wenn alle 8 feststehen: keine Wiederholung eines früheren Spiels (siehe pairQf)\n  t.qf = buildKo(t, ko, { prioBase: 100 });\n}\n\n// Haben a und b in diesem Turnier schon gegeneinander gespielt?\nconst met = (t, a, b) => a !== BYE && b !== BYE && Object.values(t.matches).some(m => m.status === 'done' && !m.bye && m.p.includes(a) && m.p.includes(b));\n// Viertelfinale (Doppel-K.-o. bis zu den letzten 8): Die 4 aus der Gewinnerrunde bekommen je einen aus der\n// Verliererrunde. Unter allen 24 Zuordnungen die mit den wenigsten Wiederholungen, bei Gleichstand die\n// geplante (bzw. die mit den wenigsten Änderungen). Rein aus dem Zustand berechnet, also überall gleich.\nfunction pairQf(t) {\n  if (!t.qf || t.qfPaired) return false;\n  if (t.qfAny) return pairQfAny(t);\n  const Q = t.qf.map(id => t.matches[id]);\n  if (Q.some(m => m.p[0] != null || m.p[1] != null)) { t.qfPaired = true; return false; } // schon gefüllt (alter Stand)\n  const src = Q.map(m => m.src.slice());\n  if (!src.flat().every(s => t.matches[s.m].status === 'done')) return false;\n  const who = s => { const f = t.matches[s.m]; return s.r === 'W' ? f.p[f.winner] : f.p[1 - f.winner]; };\n  const W = src.map(x => x[0]), L = src.map(x => x[1]);\n  let best = null;\n  const perm = (arr, k = 0) => {\n    if (k === arr.length) {\n      const rep = arr.reduce((n, j, i) => n + (met(t, who(W[i]), who(L[j])) ? 1 : 0), 0);\n      const moved = arr.reduce((n, j, i) => n + (j !== i ? 1 : 0), 0);\n      if (!best || rep < best.rep || (rep === best.rep && moved < best.moved)) best = { rep, moved, arr: arr.slice() };\n      return;\n    }\n    for (let i = k; i < arr.length; i++) { [arr[k], arr[i]] = [arr[i], arr[k]]; perm(arr, k + 1); [arr[k], arr[i]] = [arr[i], arr[k]]; }\n  };\n  perm([0, 1, 2, 3]);\n  Q.forEach((m, i) => { m.src = [W[i], L[best.arr[i]]]; });\n  t.qfPaired = true;\n  return true;\n}\n\n// Viertelfinale nach Gruppen: Sobald alle 8 feststehen, so paaren, dass niemand auf einen früheren Gegner\n// (z. B. aus der eigenen Gruppe) trifft. Unter allen Aufteilungen die mit den wenigsten Wiederholungen,\n// dann die mit den wenigsten Änderungen am geplanten Baum. Freilose bleiben, wo sie sind.\nfunction pairQfAny(t) {\n  const Q = t.qf.map(id => t.matches[id]);\n  const E = [];\n  for (const m of Q) for (const k of [0, 1]) {\n    if (m.p[k] != null) E.push({ name: m.p[k], fixed: true });\n    else if (m.src[k]) {\n      const f = t.matches[m.src[k].m];\n      if (f.status !== 'done') return false;\n      E.push({ name: m.src[k].r === 'W' ? f.p[f.winner] : f.p[1 - f.winner], src: m.src[k] });\n    } else return false;\n  }\n  const n = E.length, M = E.map(a => E.map(b => met(t, a.name, b.name)));\n  let best = null;\n  const cur = [], used = new Array(n).fill(false);\n  const go = () => {\n    if (cur.length === n) {\n      let rep = 0, moved = 0;\n      for (let s = 0; s < n; s += 2) rep += M[cur[s]][cur[s + 1]] ? 1 : 0;\n      for (let s = 0; s < n; s++) { if ((cur[s] >> 1) !== (s >> 1)) moved += E[cur[s]].name === BYE ? 99 : 1; }\n      if (!best || rep < best.rep || (rep === best.rep && moved < best.moved)) best = { rep, moved, arr: cur.slice() };\n      return;\n    }\n    for (let i = 0; i < n; i++) {\n      if (used[i]) continue;\n      if (cur.length % 2 === 1 && i < cur[cur.length - 1]) continue; // Paar (a,b) = (b,a): nur einmal prüfen\n      used[i] = true; cur.push(i); go(); cur.pop(); used[i] = false;\n    }\n  };\n  go();\n  Q.forEach((m, i) => [0, 1].forEach(k => {\n    const e = E[best.arr[2 * i + k]];\n    if (e.src) { m.src[k] = e.src; m.p[k] = null; } else { m.src[k] = null; m.p[k] = e.name; }\n  }));\n  t.qfPaired = true;\n  return true;\n}\n\n// Gruppen: Jeder gegen jeden (Rundenplan nach dem Kreisverfahren)\nfunction roundRobin(players) {\n  const list = players.slice();\n  if (list.length % 2) list.push(null);\n  const n = list.length, rounds = [];\n  for (let r = 0; r < n - 1; r++) {\n    const pairs = [];\n    for (let i = 0; i < n / 2; i++) {\n      const a = list[i], b = list[n - 1 - i];\n      if (a != null && b != null) pairs.push(r % 2 ? [b, a] : [a, b]);\n    }\n    rounds.push(pairs);\n    list.splice(1, 0, list.pop());\n  }\n  return rounds;\n}\n\nfunction buildGroups(t, players, preset) {\n  const G = preset ? preset.length : Math.max(1, Math.min(t.groupCfg.groups, Math.floor(players.length / 2)));\n  t.groups = Array.from({ length: G }, (_, g) => ({ name: 'Gruppe ' + String.fromCharCode(65 + g), players: preset ? preset[g].slice() : [] }));\n  if (!preset) players.forEach((p, i) => {\n    const row = Math.floor(i / G), col = i % G;\n    t.groups[row % 2 ? G - 1 - col : col].players.push(p);\n  });\n  t.groups.forEach((g, gi) => {\n    roundRobin(g.players).forEach((pairs, r) => pairs.forEach((pr, i) => {\n      const id = newMatch(t, { stage: 'G', group: gi, label: g.name, prio: r + 1, idx: gi * 100 + i });\n      t.matches[id].p = pr.slice();\n    }));\n  });\n}\n\nfunction standings(t, gi) {\n  const g = t.groups[gi];\n  const rows = Object.fromEntries(g.players.map(p => [p, { name: p, played: 0, won: 0, lost: 0, rf: 0, ra: 0 }]));\n  const ms = Object.values(t.matches).filter(m => m.stage === 'G' && m.group === gi && m.status === 'done');\n  for (const m of ms) {\n    for (const k of [0, 1]) {\n      const r = rows[m.p[k]];\n      r.played++; r.rf += m.score[k]; r.ra += m.score[1 - k];\n      if (m.winner === k) r.won++; else r.lost++;\n    }\n  }\n  const h2h = (a, b) => {\n    const m = ms.find(x => x.p.includes(a) && x.p.includes(b));\n    return m ? (m.p[m.winner] === a ? -1 : 1) : 0;\n  };\n  const list = Object.values(rows).map(r => Object.assign(r, { diff: r.rf - r.ra }));\n  list.sort((a, b) => b.won - a.won || b.diff - a.diff || b.rf - a.rf || a.name.localeCompare(b.name));\n  // Bei genau zwei Punktgleichen entscheidet der direkte Vergleich\n  for (let i = 0; i < list.length - 1; i++) {\n    const same = list.filter(r => r.won === list[i].won);\n    if (same.length === 2 && list[i + 1].won === list[i].won && h2h(list[i].name, list[i + 1].name) > 0) {\n      [list[i], list[i + 1]] = [list[i + 1], list[i]];\n      i++;\n    }\n  }\n  const total = g.players.length * (g.players.length - 1) / 2;\n  return { rows: list, complete: ms.length === total };\n}\n\n// Vergleich über Gruppen hinweg (z. B. „beste Dritte“): Anteil Siege, dann Differenz und gewonnene\n// Racks je Spiel. Bei gleich großen Gruppen ist das dieselbe Reihenfolge wie Siege, Diff, Racks.\nconst per = (x, r) => (r.played ? x / r.played : 0);\nconst crossCmp = (a, b) => per(b.won, b) - per(a.won, a) || per(b.diff, b) - per(a.diff, a) || per(b.rf, b) - per(a.rf, a) || a.name.localeCompare(b.name);\n\n// Wer kommt in die K.-o.-Runde? Die ersten „advance“ jeder Gruppe; mit groupCfg.fill wird bis zur\n// nächsten Feldgröße (4, 8, 16, 32 …) mit den besten Dritten (bei Bedarf Vierten …) aufgefüllt.\n// pools: je Platz ab „advance“ die Rangliste über alle Gruppen (für die Anzeige „Beste Dritte“).\nfunction qualify(t, tables) {\n  const adv = t.groupCfg.advance, G = t.groups.length;\n  tables = tables || t.groups.map((_, gi) => standings(t, gi).rows);\n  const tiers = [];\n  for (let place = 0; place < adv; place++) {\n    tiers.push(tables.map((rows, g) => rows[place] && Object.assign({}, rows[place], { g, place })).filter(Boolean).sort(crossCmp));\n  }\n  const n = tiers.reduce((a, x) => a + x.length, 0), size = pow2(n);\n  let need = t.groupCfg.fill ? size - n : 0;\n  const pools = [], extra = [];\n  for (let place = adv; need > 0; place++) {\n    const pool = tables.map((rows, g) => rows[place] && Object.assign({}, rows[place], { g, place })).filter(Boolean).sort(crossCmp);\n    if (!pool.length) break;\n    const take = pool.slice(0, need);\n    pools.push({ place, list: pool, take: take.length });\n    extra.push(...take); need -= take.length;\n  }\n  if (extra.length) tiers.push(extra);\n  return { tiers, size, direct: n, extra: extra.length, pools };\n}\n\nfunction startKoAfterGroups(t) {\n  const adv = t.groupCfg.advance, G = t.groups.length;\n  const tables = t.groups.map((_, gi) => standings(t, gi).rows);\n  const Q = qualify(t, tables), size = Q.size;\n  let seeds;\n  if (!Q.extra && adv === 2 && G >= 2 && size === 2 * G) {\n    // Kreuzspiele: Gruppensieger gegen Zweite einer anderen Gruppe (A1–B2, B1–A2, ...)\n    seeds = new Array(size);\n    for (let g = 0; g < G; g++) {\n      seeds[g] = tables[g][0].name;\n      const partner = (g ^ 1) < G ? (g ^ 1) : g;\n      seeds[size - 1 - g] = tables[partner][1].name;\n    }\n  } else {\n    // Setzliste: alle Gruppensieger nach Leistung, dann die Zweiten …, dann die Aufgefüllten.\n    // So spielen die besten Sieger gegen die Aufgefüllten (oder haben Freilos), Zweite gegen Zweite.\n    const list = Q.tiers.flatMap((tier, ti) => tier.map(x => ({ name: x.name, g: x.g, tier: ti })));\n    // Erste Runde: Seed s gegen Seed size+1-s. Spieler derselben Gruppe möglichst nicht gleich gegeneinander:\n    // dann den schwächeren mit einem anderen aus derselben Stufe tauschen.\n    const opp = i => size - 1 - i;\n    const clash = i => { const j = opp(i); return j < list.length && i < list.length && list[i].g === list[j].g; };\n    for (let i = 0; i < list.length; i++) {\n      if (i >= opp(i) || !clash(i)) continue;\n      const j = opp(i);\n      for (let k = list.length - 1; k >= 0; k--) {\n        if (k === i || k === j || list[k].tier !== list[j].tier) continue;\n        [list[j], list[k]] = [list[k], list[j]];\n        if (!clash(i) && !clash(k) && !clash(opp(k))) break;\n        [list[j], list[k]] = [list[k], list[j]];\n      }\n    }\n    seeds = list.map(x => x.name);\n  }\n  buildKo(t, seededEntries(seeds, size), { prioBase: 1000 });\n  // Viertelfinale: niemand gegen einen früheren Gegner (siehe pairQfAny)\n  const qf = Object.values(t.matches).filter(m => m.stage === 'K' && m.label === 'Viertelfinale').sort((a, b) => a.idx - b.idx);\n  if (qf.length === 4) { t.qf = qf.map(m => m.id); t.qfAny = true; t.qfPaired = false; }\n  t.stage = 'ko';\n}\n\n// Ergebnisse weiterreichen, Freilose auflösen, spielbereite Spiele markieren\nfunction resolve(t) {\n  let changed = true;\n  while (changed) {\n    changed = false;\n    if (pairQf(t)) changed = true;\n    for (const m of Object.values(t.matches)) {\n      if (m.status !== 'pending') continue;\n      if (t.qf && !t.qfPaired && t.qf.includes(m.id)) continue; // Viertelfinale wartet, bis alle 8 feststehen\n      if (m.resetOf) { // Doppel-K.-o. bis zum Schluss: nur nötig, wenn der Spieler aus der Gewinnerrunde das Finale verliert\n        const f = t.matches[m.resetOf];\n        if (f.status !== 'done') continue;\n        m.p = f.p.slice();\n        if (f.winner === 0) { m.winner = 0; m.status = 'done'; m.skip = true; } else m.status = 'ready';\n        changed = true; continue;\n      }\n      for (const k of [0, 1]) {\n        const s = m.src[k];\n        if (m.p[k] == null && s) {\n          const f = t.matches[s.m];\n          if (f.status === 'done') { m.p[k] = s.r === 'W' ? f.p[f.winner] : f.p[1 - f.winner]; changed = true; }\n        }\n      }\n      if (m.p[0] != null && m.p[1] != null) {\n        if (m.p[0] === BYE || m.p[1] === BYE) {\n          m.winner = m.p[0] === BYE ? 1 : 0; m.status = 'done'; m.bye = true;\n        } else m.status = 'ready';\n        changed = true;\n      }\n    }\n  }\n  if (t.stage === 'groups' && t.groups.every((_, gi) => standings(t, gi).complete)) {\n    startKoAfterGroups(t);\n    return resolve(t);\n  }\n  const fin = t.finalId && t.matches[t.finalId];\n  if (fin && fin.status === 'done' && !fin.bye) { t.champion = fin.p[fin.winner]; t.stage = 'done'; }\n  else if (fin && fin.status === 'done') { t.champion = fin.p[fin.winner]; t.stage = 'done'; }\n}\n\nconst ACTIVE = ['called', 'live', 'confirm'];\n\n// ---------- Sudden Death: jeder hat t.lives Leben, jede verlorene Partie kostet eins ----------\n// Kein fester Plan: Wird ein Tisch frei, werden zwei freie Spieler gepaart – wer weniger gespielt hat\n// (bzw. länger wartet) zuerst, als Gegner möglichst jemand, gegen den man noch nicht (oder seltener) gespielt hat.\n// Alles nur aus dem Zustand berechnet (keine Zufallszahlen), damit Tablets ohne WLAN dasselbe Ergebnis rechnen.\nconst alive = t => t.players.filter(p => t.life[p] > 0);\nfunction sdStats(t) {\n  const st = Object.fromEntries(t.players.map(p => [p, { games: 0, last: -1, vs: {} }]));\n  for (const m of Object.values(t.matches)) {\n    if (m.status !== 'done' && !ACTIVE.includes(m.status) && m.status !== 'ready') continue;\n    for (const k of [0, 1]) {\n      const a = st[m.p[k]], b = m.p[1 - k];\n      a.games++; a.vs[b] = (a.vs[b] || 0) + 1;\n      if (m.status === 'done') a.last = Math.max(a.last, m.sdN || 0);\n    }\n  }\n  return st;\n}\nfunction sdPair(t, freeTables) {\n  if (t.stage === 'done') return;\n  const ms = Object.values(t.matches);\n  const busy = new Set(ms.filter(m => ACTIVE.includes(m.status) || m.status === 'ready').flatMap(m => m.p));\n  const st = sdStats(t), order = t.players.slice(), live = alive(t);\n  const vs = (a, b) => st[a].vs[b] || 0;\n  // Nur gegen einen Gegner, den man bisher am seltensten hatte (unter allen, die noch im Spiel sind).\n  // Ist so einer gerade am Tisch, wartet man lieber kurz, statt sofort denselben Gegner wieder zu bekommen.\n  const fewest = a => Math.min(...live.filter(c => c !== a).map(c => vs(a, c)));\n  const ok = (a, b) => vs(a, b) <= fewest(a) && vs(a, b) <= fewest(b);\n  const idle = live.filter(p => !busy.has(p))\n    .sort((a, b) => st[a].games - st[b].games || st[a].last - st[b].last || order.indexOf(a) - order.indexOf(b));\n  const make = (a, b) => newMatch(t, { stage: 'S', label: 'Spiel ' + (Object.keys(t.matches).length + 1), prio: t.seq, idx: 0, p: [a, b], status: 'ready' });\n  let n = freeTables, made = 0;\n  const rest = idle.slice();\n  for (let i = 0; i < rest.length && n > 0; i++) {\n    const a = rest[i];\n    const cand = rest.filter((b, j) => j > i && ok(a, b));\n    if (!cand.length) continue;\n    const b = cand.reduce((x, y) => (vs(a, y) < vs(a, x) ? y : x));\n    rest.splice(rest.indexOf(b), 1); rest.splice(i, 1); i--;\n    make(a, b); n--; made++;\n  }\n  // Niemand am Tisch, aber keine „neue“ Paarung möglich: dann eben den besten verfügbaren Gegner\n  const running = ms.some(m => ACTIVE.includes(m.status) || m.status === 'ready');\n  if (!made && !running && n > 0 && rest.length >= 2) {\n    const a = rest[0], b = rest.slice(1).reduce((x, y) => (vs(a, y) < vs(a, x) ? y : x));\n    make(a, b);\n  }\n}\nfunction sdFinish(t, m) {\n  const loser = m.p[1 - m.winner];\n  t.sdCount = (t.sdCount || 0) + 1; m.sdN = t.sdCount;\n  t.life[loser] = Math.max(0, t.life[loser] - 1);\n  if (!t.life[loser]) t.out.push(loser); // Reihenfolge des Ausscheidens = Platzierung von hinten\n  const left = alive(t);\n  if (left.length === 1) { t.champion = left[0]; t.stage = 'done'; }\n}\n// Multiball: Wer das Ausstoßen gewinnt, wählt die Disziplin der Partie (m.disc)\nconst MULTI = { multi: ['8', '9', '10'], multiL: ['9', '10'] };\n\n// Reihenfolge der Warteschlange: zurückgestellte Spiele (lp = Priorität beim Zurückstellen) stehen hinter allen,\n// die damals warteten, aber vor später entstehenden Runden\n// fr: von der Turnierleitung wieder aufgerufen (steht vor allen wartenden Spielen)\nconst qEff = m => (m.fr != null ? -1e9 + m.fr : m.lp != null ? m.lp : m.prio);\nconst queueOrder = (a, b) => qEff(a) - qEff(b) || (a.lp != null) - (b.lp != null) || (a.ls || 0) - (b.ls || 0) || a.idx - b.idx;\nfunction assignTables(t) {\n  if (t.stage === 'done' || t.kind === 'liga') return [];\n  if (t.mode === 'sudden') {\n    const act = Object.values(t.matches).filter(m => ACTIVE.includes(m.status));\n    const used = new Set(act.map(m => m.table).concat(t.extraBusy || []));\n    let free = 0; for (let tb = 1; tb <= t.tables; tb++) if (!used.has(tb) && !(t.blocked || []).includes(tb)) free++;\n    const waiting = Object.values(t.matches).filter(m => m.status === 'ready').length;\n    sdPair(t, free - waiting);\n  }\n  const ms = Object.values(t.matches);\n  const usedTables = new Set(ms.filter(m => ACTIVE.includes(m.status)).map(m => m.table).concat(t.extraBusy || []));\n  const busy = new Set(ms.filter(m => ACTIVE.includes(m.status)).flatMap(m => m.p));\n  const ready = ms.filter(m => m.status === 'ready').sort(queueOrder);\n  const called = [];\n  for (let tb = 1; tb <= t.tables; tb++) {\n    if (usedTables.has(tb) || (t.blocked || []).includes(tb)) continue;\n    const m = ready.find(x => x.status === 'ready' && !busy.has(x.p[0]) && !busy.has(x.p[1]));\n    if (!m) break;\n    m.status = 'called'; m.table = tb; m.calledAt = Date.now(); delete m.lp; delete m.ls; delete m.fr;\n    busy.add(m.p[0]); busy.add(m.p[1]);\n    called.push(m.id);\n  }\n  return called;\n}\n\n// Startplätze der ersten Runde (K.-o. und Doppel-K.-o.), immer paarweise: Platz 0 gegen 1, 2 gegen 3 …\nfunction slotCount(mode, n) {\n  return mode === 'double' ? Math.max(16, pow2(n)) : mode === 'double2' ? Math.max(4, pow2(n)) : pow2(n);\n}\n\n// „Selbst setzen“: vorgegebene Paarungen bzw. Gruppen prüfen. Freilos = null.\nfunction checkSeat(mode, players, seat, G) {\n  const all = new Set(players), seen = new Set();\n  const take = p => {\n    if (!all.has(p)) throw new Error(`„${p}“ steht nicht in der Spielerliste.`);\n    if (seen.has(p)) throw new Error(`„${p}“ ist doppelt gesetzt.`);\n    seen.add(p);\n  };\n  if (mode === 'groups') {\n    if (!Array.isArray(seat) || seat.length !== G || !seat.every(Array.isArray)) throw new Error('Die Gruppeneinteilung passt nicht zur Zahl der Gruppen. Bitte neu setzen.');\n    seat.forEach(g => g.forEach(take));\n    if (seat.some(g => g.length < 2)) throw new Error('Jede Gruppe braucht mindestens 2 Spieler.');\n  } else {\n    const size = slotCount(mode, players.length);\n    if (!Array.isArray(seat) || seat.length !== size) throw new Error('Die gesetzten Paarungen passen nicht zur Spielerliste. Bitte neu setzen.');\n    seat.forEach(p => { if (p != null) take(p); });\n    for (let i = 0; i < size; i += 2) if (seat[i] == null && seat[i + 1] == null) throw new Error(`Spiel ${i / 2 + 1} hat zwei Freilose. Bitte die Freilose auf verschiedene Spiele verteilen.`);\n  }\n  if (seen.size !== players.length) throw new Error('Nicht alle Spieler sind gesetzt. Bitte neu setzen.');\n}\n\nfunction create(cfg, rnd = Math.random) {\n  const players = [...new Set((cfg.players || []).map(s => String(s).trim()).filter(Boolean))];\n  const mode = cfg.mode || 'ko';\n  if (players.length < 2) throw new Error('Mindestens 2 Spieler eintragen.');\n  if (mode === 'double' && players.length < 9) throw new Error('Doppel-K.-o. bis zu den letzten 8 braucht mindestens 9 Spieler. Bitte K.-o., Doppel-K.-o. bis zum Finale oder Gruppen wählen.');\n  if (mode === 'double2' && players.length < 3) throw new Error('Doppel-K.-o. braucht mindestens 3 Spieler.');\n  if (mode === 'sudden' && players.length < 3) throw new Error('Sudden Death braucht mindestens 3 Spieler.');\n  if (mode === 'groups') {\n    const G = cfg.groupCfg?.groups || 2;\n    if (players.length < G * 2) throw new Error(`Für ${G} Gruppen braucht es mindestens ${G * 2} Spieler.`);\n    if ((cfg.groupCfg?.advance || 2) * G < 2) throw new Error('Es müssen mindestens 2 Spieler weiterkommen.');\n  }\n  const t = {\n    id: 't' + Date.now().toString(36),\n    // Bei 14.1 ist „race“ das Punkteziel (z. B. 75)\n    name: cfg.name || 'Turnier', disc: cfg.disc || '9', choices: MULTI[cfg.disc] || null, race: +cfg.race || (cfg.disc === '14.1' ? 75 : 5), raceKo: +cfg.raceKo || +cfg.race || (cfg.disc === '14.1' ? 75 : 5),\n    brk: cfg.brk || 'alternate', clock: !!cfg.clock && !['8', '14.1'].includes(String(cfg.disc || '9')), mode, tables: +cfg.tables || 6,\n    groupCfg: { groups: +(cfg.groupCfg?.groups) || 2, advance: +(cfg.groupCfg?.advance) || 2, fill: cfg.groupCfg?.fill !== false },\n    players, matches: {}, seq: 0, stage: mode === 'groups' ? 'groups' : 'ko', champion: null,\n    finalId: null, groups: [], blocked: [], createdAt: Date.now(), extraBusy: Array.isArray(cfg.extraBusy) ? cfg.extraBusy : [],\n  };\n  // Selbst gesetzt: Startplätze bzw. Gruppen wie vorgegeben, sonst Auslosung\n  let seat = null;\n  if (cfg.seat && mode !== 'sudden') {\n    seat = mode === 'groups' ? cfg.seat.map(g => (g || []).map(s => String(s).trim()))\n      : cfg.seat.map(s => (s == null || String(s).trim() === '' ? null : String(s).trim()));\n    checkSeat(mode, players, seat, Math.max(1, Math.min(t.groupCfg.groups, Math.floor(players.length / 2))));\n    t.seated = true;\n  }\n  const drawn = shuffle(players, rnd);\n  const entries = seat && mode !== 'groups' ? seat.map(p => (p == null ? BYE : p)) : null;\n  if (mode === 'ko') buildKo(t, entries || seededEntries(drawn, pow2(drawn.length)), { prioBase: 1 });\n  else if (mode === 'double') buildDouble(t, drawn, false, entries);\n  else if (mode === 'double2') buildDouble(t, drawn, true, entries);\n  else if (mode === 'sudden') {\n    t.players = drawn; t.stage = 'sudden'; t.raceKo = t.race;\n    t.lives = Math.max(1, Math.min(9, +cfg.lives || 3));\n    t.life = Object.fromEntries(drawn.map(p => [p, t.lives])); t.out = []; t.sdCount = 0;\n  }\n  else buildGroups(t, drawn, seat);\n  resolve(t);\n  assignTables(t);\n  return t;\n}\n\n// Ligaspieltag: jede Partie hat eigene Disziplin (m.disc) und eigenes Ziel (m.race)\nconst raceFor = (t, m) => (m.race != null ? m.race : m.stage === 'G' ? t.race : t.raceKo);\n\n// ---------- 14.1 endlos am Tisch-Tablet ----------\n// Eingabe wie auf der Anzeigetafel: Wie viele Kugeln liegen jetzt noch auf dem Tisch?\n// m.st hält den Spielstand mit Aufnahmen (inn) und Höchstserie (high) für die Statistik.\nconst is141 = (t, m) => (m && m.disc ? m.disc : t.disc) === '14.1';\nconst potted = (T, n) => (n <= T.table ? T.table - n : (T.table - 1) + (15 - n));\nconst new141 = k => ({ score: [0, 0], run: [0, 0], high: [0, 0], inn: [0, 0], fouls: [0, 0], log: [[], []], active: k, table: 15, bp: true, bf: false });\n// Jede Aufnahme wird für den 14.1-Spielbericht festgehalten: [Serie +, Foulpunkte −, Summe danach]\nfunction endInning(T, p, minus = 0) {\n  T.high[p] = Math.max(T.high[p], T.run[p]);\n  if (!T.log) T.log = [[], []];\n  T.log[p].push([T.run[p], minus, T.score[p]]);\n  T.run[p] = 0; T.inn[p]++;\n}\nconst ballsLeft = n => { n = +n; if (!Number.isInteger(n) || n < 1 || n > 15) throw new Error('Ungültige Anzahl Kugeln.'); return n; };\n\n// Kugeln gutschreiben. Bei 1 Kugel wird neu aufgebaut und der Spieler spielt weiter.\nfunction pot141(T, n) {\n  if (n === T.table) return 0;\n  const k = potted(T, n), a = T.active;\n  T.table = n === 1 ? 15 : n;\n  if (k > 0) { T.bp = false; T.fouls[a] = 0; }\n  T.score[a] += k; T.run[a] += k;\n  return k;\n}\n\nfunction action141(t, m, a, race) {\n  const T = m.st;\n  if (a.a === 'undo' || a.a === 'fix') {\n    const prev = (m.hist || []).pop();\n    if (prev) { m.st = prev; m.score = prev.score.slice(); }\n    m.status = 'live'; m.confirm = [false, false];\n    return;\n  }\n  if (m.status !== 'live') return;\n  if (T.bf && !['bfTake', 'bfRe'].includes(a.a)) throw new Error('Erst entscheiden: Tisch übernehmen oder neu eröffnen.');\n  m.hist = (m.hist || []).concat([JSON.parse(JSON.stringify(T))]).slice(-40);\n  const p = T.active;\n  const win = () => { if (T.score[p] >= race) { endInning(T, p); m.status = 'confirm'; m.confirm = [false, false]; return true; } return false; };\n  switch (a.a) {\n    case 'pot': pot141(T, ballsLeft(a.n)); win(); break;\n    case 'miss':\n      if (a.n != null) { pot141(T, ballsLeft(a.n)); if (win()) break; }\n      T.fouls[p] = 0; endInning(T, p); T.active = 1 - p; break;\n    case 'foul':\n      if (a.n != null) pot141(T, ballsLeft(a.n));\n      T.score[p] -= 1; T.fouls[p]++; T.bp = false;\n      if (T.fouls[p] >= 3) { T.score[p] -= 15; endInning(T, p, 16); T.fouls[p] = 0; T.table = 15; T.bp = true; } // 3. Foul in Folge: −15, neu aufbauen, gleicher Spieler eröffnet\n      else { endInning(T, p, 1); T.active = 1 - p; }\n      break;\n    case 'bfoul':\n      if (!T.bp) throw new Error('Break-Foul gibt es nur beim Eröffnungsstoß.');\n      T.score[p] -= 2; endInning(T, p, 2); T.bf = true; break;\n    case 'bfTake': if (!T.bf) return; T.bf = false; T.bp = false; T.active = 1 - p; break; // Gegner übernimmt den Tisch\n    case 'bfRe': if (!T.bf) return; T.bf = false; T.bp = true; T.table = 15; break; // Fehlbarer eröffnet neu\n    case 'swap': T.active = 1 - p; break;\n    default: m.hist.pop(); throw new Error('Unbekannte Aktion.');\n  }\n  m.score = T.score.slice();\n}\n\n// Aktionen vom Tisch-Tablet\nfunction tableAction(t, a) {\n  const m = t.matches[a.id];\n  if (!m || m.table !== +a.table || !ACTIVE.includes(m.status)) throw new Error('Dieses Spiel läuft nicht an diesem Tisch.');\n  const race = raceFor(t, m);\n  if (a.a === 'clock') { // Shot Clock: das Tisch-Tablet führt die Uhr, der Server merkt sich den Stand für Monitore und Stream\n    if (!t.clock) throw new Error('Die Shot Clock ist für dieses Turnier ausgeschaltet.');\n    if (m.status !== 'live') return;\n    const c = a.clk || {}, num = (v, d) => Math.max(0, Math.min(600, Number.isFinite(+v) ? +v : d));\n    m.clk = { run: !!c.run, left: num(c.left, 30), full: num(c.full, 30), brk: !!c.brk, paused: !!c.paused, pre: !!c.pre,\n      ext: [0, 1].map(k => (Array.isArray(c.ext) && +c.ext[k] > 0 ? 1 : 0)), at: Date.now() };\n    return;\n  }\n  if (is141(t, m) && !['lag', 'confirm'].includes(a.a)) return action141(t, m, a, race);\n  switch (a.a) {\n    case 'lag':\n      if (m.status !== 'called') return;\n      if (t.choices) {\n        if (!t.choices.includes(String(a.disc))) throw new Error('Bitte die Disziplin wählen: ' + t.choices.map(d => d + '-Ball').join(', ') + '.');\n        m.disc = String(a.disc);\n      }\n      m.breaker = a.k ? 1 : 0; m.status = 'live'; m.startedAt = Date.now();\n      if (is141(t, m)) { m.st = new141(m.breaker); m.hist = []; m.score = [0, 0]; }\n      break;\n    case 'rack': {\n      if (m.status !== 'live') return;\n      const k = a.k ? 1 : 0;\n      if (a.d > 0) {\n        m.score[k]++; m.rack++;\n        m.breaker = t.brk === 'winner' ? k : 1 - m.breaker;\n        if (m.score[k] >= race) { m.status = 'confirm'; m.confirm = [false, false]; }\n      } else if (m.score[k] > 0) { m.score[k]--; m.rack = Math.max(1, m.rack - 1); m.breaker = 1 - m.breaker; }\n      break;\n    }\n    case 'fix':\n      if (m.status !== 'confirm') return;\n      { const w = m.score[0] >= race ? 0 : 1; m.score[w]--; m.rack = Math.max(1, m.rack - 1); m.breaker = 1 - m.breaker; }\n      m.status = 'live'; m.confirm = [false, false]; break;\n    case 'confirm':\n      if (m.status !== 'confirm') return;\n      m.confirm[a.k ? 1 : 0] = true;\n      if (m.confirm[0] && m.confirm[1]) finish(t, m);\n      break;\n    default: throw new Error('Unbekannte Aktion.');\n  }\n}\n\nfunction finish(t, m) {\n  m.winner = m.score[0] > m.score[1] ? 0 : 1;\n  m.status = 'done'; m.finishedAt = Date.now();\n  if (t.mode === 'sudden') sdFinish(t, m);\n  if (m.st) { m.inn = m.st.inn.slice(); m.hs = m.st.high.slice(); m.log = m.st.log || null; m.st = null; m.hist = []; } // 14.1-Statistik bleibt am Spiel\n  resolve(t);\n  assignTables(t);\n}\n\n// Aktionen der Turnierleitung\nfunction adminAction(t, a) {\n  const m = a.id && t.matches[a.id];\n  switch (a.a) {\n    case 'result': {\n      if (!m || m.status === 'done' || m.status === 'pending' || m.bye) throw new Error('Für dieses Spiel kann kein Ergebnis eingetragen werden.');\n      const s = [Math.max(0, +a.s0 | 0), Math.max(0, +a.s1 | 0)];\n      if (s[0] === s[1]) throw new Error('Ein Spiel kann nicht unentschieden enden.');\n      m.score = s; if (!m.table) m.table = null;\n      finish(t, m); break;\n    }\n    case 'recall': // Spiel vom Tisch nehmen, kommt wieder in die Warteschlange\n      if (!m || !ACTIVE.includes(m.status)) throw new Error('Spiel läuft nicht.');\n      Object.assign(m, { status: 'ready', table: null, score: [0, 0], rack: 1, breaker: null, confirm: [false, false], st: null, hist: [] });\n      if (t.choices) m.disc = null;\n      assignTables(t); break;\n    case 'later': { // Spieler fehlt: Spiel vom Tisch nehmen und hinter alle wartenden Spiele stellen\n      if (!m || !ACTIVE.includes(m.status)) throw new Error('Spiel läuft nicht.');\n      const wait = Object.values(t.matches).filter(x => x.status === 'ready' && x !== m);\n      Object.assign(m, { status: 'ready', table: null, score: [0, 0], rack: 1, breaker: null, confirm: [false, false], st: null, hist: [], clk: null });\n      if (t.choices) m.disc = null;\n      m.lp = Math.max(m.prio, ...wait.map(qEff)); t.lseq = (t.lseq || 0) + 1; m.ls = t.lseq;\n      assignTables(t); break;\n    }\n    case 'sooner': { // Zurückgestelltes Spiel wieder aufrufen: an die Spitze der Warteschlange\n      if (!m || m.status !== 'ready') throw new Error('Das Spiel wartet nicht.');\n      delete m.lp; delete m.ls; t.fseq = (t.fseq || 0) + 1; m.fr = t.fseq;\n      assignTables(t); break;\n    }\n    case 'block': {\n      const tb = +a.table;\n      t.blocked = t.blocked || [];\n      if (t.blocked.includes(tb)) t.blocked = t.blocked.filter(x => x !== tb); else t.blocked.push(tb);\n      assignTables(t); break;\n    }\n    case 'tables':\n      t.tables = Math.max(1, Math.min(24, +a.n || t.tables)); assignTables(t); break;\n    default: throw new Error('Unbekannte Aktion.');\n  }\n}\n\nmodule.exports = { slotCount, queueOrder, BYE, MULTI, alive, create, tableAction, adminAction, standings, qualify, assignTables, resolve, seedOrder, roundRobin, ACTIVE, raceFor };\n");
mods['./liga-data.json']={
 "saison": "2026/27",
 "quelle": "VeVeTo (HPBV), Stand 02.12.2026",
 "teams": [
  {
   "id": "g1",
   "name": "PBC Gelnhausen 1",
   "liga": "Oberliga 41",
   "klasse": "OL"
  },
  {
   "id": "g2",
   "name": "PBC Gelnhausen 2",
   "liga": "Verbandsliga 51",
   "klasse": "VL"
  },
  {
   "id": "g3",
   "name": "PBC Gelnhausen 3",
   "liga": "Landesliga 62",
   "klasse": "LL"
  },
  {
   "id": "g4",
   "name": "PBC Gelnhausen 4",
   "liga": "Landesliga 62",
   "klasse": "LL"
  },
  {
   "id": "g5",
   "name": "PBC Gelnhausen 5",
   "liga": "Bezirksliga 72",
   "klasse": "BL"
  }
 ],
 "fixtures": [
  {
   "id": "f0",
   "team": "g1",
   "date": "2026-10-03",
   "spieltag": 2,
   "home": "PBC Gelnhausen 1",
   "away": "TuS Makkabi Frankfurt 2",
   "result": "5:3"
  },
  {
   "id": "f1",
   "team": "g1",
   "date": "2026-10-24",
   "spieltag": 4,
   "home": "PBC Gelnhausen 1",
   "away": "BV Mörfelden-Walldorf 2",
   "result": "3:5"
  },
  {
   "id": "f2",
   "team": "g1",
   "date": "2026-12-19",
   "spieltag": 7,
   "home": "PBC Gelnhausen 1",
   "away": "BV Mörfelden-Walldorf 1",
   "result": ""
  },
  {
   "id": "f3",
   "team": "g1",
   "date": "2027-01-23",
   "spieltag": 9,
   "home": "PBC Gelnhausen 1",
   "away": "BV Mörfelden-Walldorf 3",
   "result": ""
  },
  {
   "id": "f4",
   "team": "g1",
   "date": "2027-02-06",
   "spieltag": 10,
   "home": "PBC Gelnhausen 1",
   "away": "BC Wiesbaden 2000 1",
   "result": ""
  },
  {
   "id": "f5",
   "team": "g1",
   "date": "2027-02-27",
   "spieltag": 12,
   "home": "PBC Gelnhausen 1",
   "away": "SG Johannesberg 2",
   "result": ""
  },
  {
   "id": "f6",
   "team": "g1",
   "date": "2027-03-27",
   "spieltag": 14,
   "home": "PBC Gelnhausen 1",
   "away": "PBC Dreieich-Sprendlingen 1",
   "result": ""
  },
  {
   "id": "f7",
   "team": "g1",
   "date": "2027-04-17",
   "spieltag": 15,
   "home": "PBC Gelnhausen 1",
   "away": "Billard Bianco Dieburg 1",
   "result": ""
  },
  {
   "id": "f8",
   "team": "g1",
   "date": "2027-05-22",
   "spieltag": 17,
   "home": "PBC Gelnhausen 1",
   "away": "PBV Limburg 1",
   "result": ""
  },
  {
   "id": "f9",
   "team": "g2",
   "date": "2026-09-19",
   "spieltag": 1,
   "home": "PBC Gelnhausen 2",
   "away": "BV Mörfelden-Walldorf 5",
   "result": "2:6"
  },
  {
   "id": "f10",
   "team": "g2",
   "date": "2026-10-03",
   "spieltag": 2,
   "home": "PBC Gelnhausen 2",
   "away": "1. PBC Bad Wildungen 1",
   "result": "5:3"
  },
  {
   "id": "f11",
   "team": "g2",
   "date": "2026-12-12",
   "spieltag": 6,
   "home": "PBC Gelnhausen 2",
   "away": "1. PBC Gießen 1986 1",
   "result": ""
  },
  {
   "id": "f12",
   "team": "g2",
   "date": "2027-01-09",
   "spieltag": 8,
   "home": "PBC Gelnhausen 2",
   "away": "1. PBC Bad Wildungen 2",
   "result": ""
  },
  {
   "id": "f13",
   "team": "g2",
   "date": "2027-01-23",
   "spieltag": 9,
   "home": "PBC Gelnhausen 2",
   "away": "SG Johannesberg 3",
   "result": ""
  },
  {
   "id": "f14",
   "team": "g2",
   "date": "2027-02-27",
   "spieltag": 12,
   "home": "PBC Gelnhausen 2",
   "away": "1. PBC Karben 1",
   "result": ""
  },
  {
   "id": "f15",
   "team": "g2",
   "date": "2027-03-13",
   "spieltag": 13,
   "home": "PBC Gelnhausen 2",
   "away": "1. BSC 96 Dill Katzenfurt 1",
   "result": ""
  },
  {
   "id": "f16",
   "team": "g2",
   "date": "2027-03-27",
   "spieltag": 14,
   "home": "PBC Gelnhausen 2",
   "away": "PBC Ronshausen 1",
   "result": ""
  },
  {
   "id": "f17",
   "team": "g2",
   "date": "2027-05-01",
   "spieltag": 16,
   "home": "PBC Gelnhausen 2",
   "away": "Billard Wölfe Gießen 1",
   "result": ""
  },
  {
   "id": "f18",
   "team": "g3",
   "date": "2026-09-19",
   "spieltag": 1,
   "home": "PBC Gelnhausen 3",
   "away": "PBC Gelnhausen 4",
   "result": "5:3"
  },
  {
   "id": "f19",
   "team": "g3",
   "date": "2026-10-23",
   "spieltag": 3,
   "home": "PBC Gelnhausen 3",
   "away": "PBC Pool Sharks Ortenberg 1",
   "result": "4:4"
  },
  {
   "id": "f20",
   "team": "g3",
   "date": "2026-10-25",
   "spieltag": 4,
   "home": "PBC Gelnhausen 3",
   "away": "Billard Bianco Dieburg 3",
   "result": "8:0"
  },
  {
   "id": "f21",
   "team": "g3",
   "date": "2026-11-28",
   "spieltag": 5,
   "home": "PBC Gelnhausen 3",
   "away": "BV Schierstein 3",
   "result": "3:5"
  },
  {
   "id": "f22",
   "team": "g3",
   "date": "2027-02-13",
   "spieltag": 11,
   "home": "PBC Gelnhausen 3",
   "away": "1. PBC Karben 2",
   "result": ""
  },
  {
   "id": "f23",
   "team": "g3",
   "date": "2027-04-17",
   "spieltag": 15,
   "home": "PBC Gelnhausen 3",
   "away": "Billard Bianco Dieburg 4",
   "result": ""
  },
  {
   "id": "f24",
   "team": "g3",
   "date": "2027-05-01",
   "spieltag": 16,
   "home": "PBC Gelnhausen 3",
   "away": "BV Kahl a. Main 2",
   "result": ""
  },
  {
   "id": "f25",
   "team": "g3",
   "date": "2027-05-22",
   "spieltag": 17,
   "home": "PBC Gelnhausen 3",
   "away": "BC Frankfurt 1912 1",
   "result": ""
  },
  {
   "id": "f26",
   "team": "g3",
   "date": "2027-06-05",
   "spieltag": 18,
   "home": "PBC Gelnhausen 3",
   "away": "BV Mörfelden-Walldorf 8",
   "result": ""
  },
  {
   "id": "f27",
   "team": "g4",
   "date": "2026-10-17",
   "spieltag": 3,
   "home": "PBC Gelnhausen 4",
   "away": "BC Frankfurt 1912 1",
   "result": "1:7"
  },
  {
   "id": "f28",
   "team": "g4",
   "date": "2026-10-24",
   "spieltag": 4,
   "home": "PBC Gelnhausen 4",
   "away": "BV Schierstein 3",
   "result": "1:7"
  },
  {
   "id": "f29",
   "team": "g4",
   "date": "2026-11-29",
   "spieltag": 5,
   "home": "PBC Gelnhausen 4",
   "away": "Billard Bianco Dieburg 3",
   "result": "7:1"
  },
  {
   "id": "f30",
   "team": "g4",
   "date": "2026-12-19",
   "spieltag": 7,
   "home": "PBC Gelnhausen 4",
   "away": "PBC Pool Sharks Ortenberg 1",
   "result": ""
  },
  {
   "id": "f31",
   "team": "g4",
   "date": "2027-01-23",
   "spieltag": 9,
   "home": "PBC Gelnhausen 4",
   "away": "1. PBC Karben 2",
   "result": ""
  },
  {
   "id": "f32",
   "team": "g4",
   "date": "2027-02-06",
   "spieltag": 10,
   "home": "PBC Gelnhausen 4",
   "away": "PBC Gelnhausen 3",
   "result": ""
  },
  {
   "id": "f33",
   "team": "g4",
   "date": "2027-02-13",
   "spieltag": 11,
   "home": "PBC Gelnhausen 4",
   "away": "BV Kahl a. Main 2",
   "result": ""
  },
  {
   "id": "f34",
   "team": "g4",
   "date": "2027-04-17",
   "spieltag": 15,
   "home": "PBC Gelnhausen 4",
   "away": "BV Mörfelden-Walldorf 8",
   "result": ""
  },
  {
   "id": "f35",
   "team": "g4",
   "date": "2027-05-22",
   "spieltag": 17,
   "home": "PBC Gelnhausen 4",
   "away": "Billard Bianco Dieburg 4",
   "result": ""
  },
  {
   "id": "f36",
   "team": "g5",
   "date": "2026-10-03",
   "spieltag": 2,
   "home": "PBC Gelnhausen 5",
   "away": "BC Frankfurt 1912 3",
   "result": "3:5"
  },
  {
   "id": "f37",
   "team": "g5",
   "date": "2026-12-12",
   "spieltag": 6,
   "home": "PBC Gelnhausen 5",
   "away": "SG Johannesberg 6",
   "result": ""
  },
  {
   "id": "f38",
   "team": "g5",
   "date": "2026-12-19",
   "spieltag": 7,
   "home": "PBC Gelnhausen 5",
   "away": "PBC Pool Sharks Ortenberg 2",
   "result": ""
  },
  {
   "id": "f39",
   "team": "g5",
   "date": "2027-01-09",
   "spieltag": 8,
   "home": "PBC Gelnhausen 5",
   "away": "Pool Devils Neu Anspach 4",
   "result": ""
  },
  {
   "id": "f40",
   "team": "g5",
   "date": "2027-02-27",
   "spieltag": 12,
   "home": "PBC Gelnhausen 5",
   "away": "BV Kahl a. Main 4",
   "result": ""
  },
  {
   "id": "f41",
   "team": "g5",
   "date": "2027-03-13",
   "spieltag": 13,
   "home": "PBC Gelnhausen 5",
   "away": "1. PBC Karben 3",
   "result": ""
  },
  {
   "id": "f42",
   "team": "g5",
   "date": "2027-03-27",
   "spieltag": 14,
   "home": "PBC Gelnhausen 5",
   "away": "1. PBC Karben 4",
   "result": ""
  },
  {
   "id": "f43",
   "team": "g5",
   "date": "2027-06-05",
   "spieltag": 18,
   "home": "PBC Gelnhausen 5",
   "away": "SG Johannesberg 8",
   "result": ""
  }
 ],
 "veveto": {
  "saison": 9,
  "staffel": {
   "Oberliga 41": 67,
   "Verbandsliga 51": 66,
   "Verbandsliga 52": 65,
   "Landesliga 61": 68,
   "Landesliga 62": 69,
   "Landesliga 63": 75,
   "Bezirksliga 71": 70,
   "Bezirksliga 72": 72,
   "Bezirksliga 73": 71,
   "Bezirksliga 74": 73,
   "Bezirksliga 75": 79
  }
 }
};
const LG=load("'use strict';\n// Ligaspieltage (HPBV): Spielplan der Heimspiele, Aufstellung je Durchgang, Partien an die Tische.\n// Ein laufender Spieltag ist ein „Container“ wie ein Turnier (t.matches), damit die Tisch-Tablets\n// ihn mit denselben Aktionen bedienen (engine.tableAction). Partien haben eigene Disziplin und Ziel.\nconst E = require('./engine');\nconst DATA = require('./liga-data.json');\n\n// Spielmodus laut HPBV-Spielberichten: 8 Partien in 2 Durchgängen\nconst DISC = ['14.1', '8', '9', '10', '14.1', '8', '10', '9'];\n// Ausspielziele (14.1 in Bällen, sonst Race to) je Klasse\nconst ZIEL = {\n  OL: { '14.1': 125, 8: 7, 9: 9, 10: 7 },\n  VL: { '14.1': 100, 8: 6, 9: 7, 10: 6 },\n  LL: { '14.1': 75, 8: 5, 9: 6, 10: 5 },\n  BL: { '14.1': 50, 8: 4, 9: 5, 10: 4 },\n};\nconst discName = d => (d === '14.1' ? '14.1 endlos' : d + '-Ball');\nconst clean = (s, max) => String(s ?? '').replace(/[\\u0000-\\u001f<>]/g, '').replace(/\\s+/g, ' ').trim().slice(0, max);\nconst norm = s => clean(s, 60).toLowerCase();\n// Passnummer aus dem Mannschaftspass (VeVeTo, state.liga.pass), sonst null\nconst passNr = (L, team, name) => { const p = ((L && L.pass) || {})[team], n = norm(name); const x = p && n && p.list.find(y => norm(y.name) === n); return x ? x.nr : null; };\n\nfunction init(state) {\n  state.liga = state.liga || {};\n  const L = state.liga;\n  L.teams = L.teams && L.teams.length ? L.teams : DATA.teams;\n  L.fixtures = L.fixtures && L.fixtures.length ? L.fixtures : DATA.fixtures.map(f => Object.assign({}, f));\n  L.saison = L.saison || DATA.saison;\n  L.days = L.days || {};\n  L.veveto = DATA.veveto; // Saison und Staffel-IDs für die Mannschaftspässe (src/veveto.js)\n  return L;\n}\n\nconst team = (L, id) => L.teams.find(t => t.id === id);\nconst fixture = (L, fid) => L.fixtures.find(f => f.id === fid);\nconst dayOf = (L, fid) => L.days[fid];\nconst activeDays = L => Object.values(L.days || {}).filter(d => d.stage !== 'done');\n\nfunction start(L, fid) {\n  const f = fixture(L, fid);\n  if (!f) throw new Error('Begegnung nicht gefunden.');\n  if (L.days[fid]) return L.days[fid];\n  const tm = team(L, f.team);\n  const ziel = ZIEL[tm.klasse] || ZIEL.LL;\n  const d = { id: 'L' + fid, kind: 'liga', fid, name: `${f.home} – ${f.away}`, liga: tm.liga, klasse: tm.klasse,\n    home: f.home, away: f.away, date: f.date, brk: 'winner', // Sportprogramm Pool 1.2: Ligabetrieb mit Winnerbreak\n    tables: 6, stage: 'lineup', round: 1, matches: {}, startedAt: Date.now() };\n  DISC.forEach((disc, i) => {\n    const id = `${d.id}-p${i + 1}`;\n    d.matches[id] = { id, idx: i, prio: i, round: i < 4 ? 1 : 2, disc, race: ziel[disc], label: `Partie ${i + 1} · ${discName(disc)}`,\n      p: [null, null], src: [null, null], score: [0, 0], status: 'open', table: null, want: null, winner: null, breaker: null, rack: 1, confirm: [false, false] };\n  });\n  L.days[fid] = d;\n  return d;\n}\n\nconst list = d => Object.values(d.matches).sort((a, b) => a.idx - b.idx);\n\n// Aufstellung eines Durchgangs: rows = [{home, away, table}] für die 4 Partien\nfunction lineup(L, fid, round, rows, short) {\n  const d = dayOf(L, fid);\n  if (!d) throw new Error('Spieltag nicht gestartet.');\n  round = +round === 2 ? 2 : 1;\n  const ms = list(d);\n  if (round === 2 && ms.slice(0, 4).some(m => m.status !== 'done')) throw new Error('Der 2. Durchgang wird erst aufgestellt, wenn der 1. fertig ist.');\n  const part = ms.filter(m => m.round === round);\n  if (part.some(m => m.status !== 'open' && !m.forfeit)) throw new Error(`Der ${round}. Durchgang ist schon aufgestellt.`);\n  if (!Array.isArray(rows) || rows.length !== 4) throw new Error('Bitte alle 4 Partien aufstellen.');\n  // Mit drei Spielern angetreten (Heim/Gast): bleibt für den ganzen Spieltag bestehen\n  if (Array.isArray(short)) [0, 1].forEach(k => { if (short[k] && !(d.short || [])[k]) setShort(d, k, false); });\n  const errs = [];\n  rows.forEach((r, k) => {\n    const m = part[k];\n    if (m.forfeit || isStruck(d, m)) return;\n    const h = clean(r.home, 40), a = clean(r.away, 40), tb = +r.table;\n    if (!h || !a) errs.push(`Partie ${m.idx + 1}: bitte beide Spieler eintragen.`);\n    if (!(tb >= 1 && tb <= d.tables)) errs.push(`Partie ${m.idx + 1}: bitte einen Tisch 1–${d.tables} wählen.`);\n  });\n  // Ein Spieler darf an einem Spieltag dieselbe Disziplin nicht zweimal spielen\n  const taken = ms.filter(m => m.round !== round && m.p[0]).flatMap(m => [[0, norm(m.p[0]), m.disc, m.idx], [1, norm(m.p[1]), m.disc, m.idx]]);\n  rows.forEach((r, k) => {\n    const m = part[k];\n    if (m.forfeit || isStruck(d, m)) return;\n    [[0, r.home], [1, r.away]].forEach(([side, nm]) => {\n      const n = norm(nm); if (!n) return;\n      const clash = taken.find(x => x[0] === side && x[1] === n && x[2] === m.disc);\n      if (clash) errs.push(`${clean(nm, 40)} hat ${discName(m.disc)} schon in Partie ${clash[3] + 1} gespielt.`);\n      taken.push([side, n, m.disc, m.idx]);\n    });\n  });\n  if (errs.length) throw new Error(errs.join(' '));\n  rows.forEach((r, k) => {\n    if (part[k].forfeit || isStruck(d, part[k])) return;\n    const p = [clean(r.home, 40), clean(r.away, 40)];\n    Object.assign(part[k], { p, pn: [passNr(L, d.home, p[0]), passNr(L, d.away, p[1])], want: +r.table, status: 'ready' });\n  });\n  applyShort(d);\n  d.round = round; d.stage = 'running';\n  update(d);\n}\n\n// Verdeckte Aufstellung (Wunsch des Vereins): Heim stellt zuerst auf, die Namen bleiben auf dem Server\n// (d.hidden) und gehen an niemanden, bis der Gast seine Spieler eingetragen hat. Dann wird beides\n// zusammen als normale Aufstellung übernommen (lineup).\nfunction lineupHome(L, fid, round, rows, short) {\n  const d = dayOf(L, fid);\n  if (!d) throw new Error('Spieltag nicht gestartet.');\n  round = +round === 2 ? 2 : 1;\n  const ms = list(d);\n  if (round === 2 && ms.slice(0, 4).some(m => m.status !== 'done')) throw new Error('Der 2. Durchgang wird erst aufgestellt, wenn der 1. fertig ist.');\n  const part = ms.filter(m => m.round === round);\n  if (part.some(m => m.status !== 'open' && !m.forfeit)) throw new Error(`Der ${round}. Durchgang ist schon aufgestellt.`);\n  if (d.hidden && d.hidden.round === round) throw new Error('Die Heimmannschaft hat schon aufgestellt.');\n  if (!Array.isArray(rows) || rows.length !== 4) throw new Error('Bitte alle 4 Partien aufstellen.');\n  if (Array.isArray(short) && short[0] && !(d.short || [])[0]) setShort(d, 0, false);\n  const errs = [], taken = ms.filter(m => m.round !== round && m.p[0]).map(m => [norm(m.p[0]), m.disc, m.idx]);\n  rows.forEach((r, k) => {\n    const m = part[k];\n    if (m.forfeit || isStruck(d, m)) return;\n    const h = clean(r.home, 40), tb = +r.table, n = norm(h);\n    if (!h) errs.push(`Partie ${m.idx + 1}: bitte den Heimspieler eintragen.`);\n    if (!(tb >= 1 && tb <= d.tables)) errs.push(`Partie ${m.idx + 1}: bitte einen Tisch 1–${d.tables} wählen.`);\n    const clash = n && taken.find(x => x[0] === n && x[1] === m.disc);\n    if (clash) errs.push(`${h} hat ${discName(m.disc)} schon in Partie ${clash[2] + 1} gespielt.`);\n    if (n) taken.push([n, m.disc, m.idx]);\n  });\n  if (errs.length) throw new Error(errs.join(' '));\n  d.hidden = { round, at: Date.now(), rows: rows.map((r, k) => ({ home: clean(r.home, 40), table: +r.table || part[k].idx % 4 + 1 })) };\n  update(d);\n}\n// Gast stellt auf: Heimnamen aus d.hidden dazunehmen, dann alles aufdecken\nfunction lineupGuest(L, fid, round, rows, short) {\n  const d = dayOf(L, fid);\n  if (!d) throw new Error('Spieltag nicht gestartet.');\n  round = +round === 2 ? 2 : 1;\n  const h = d.hidden;\n  if (!h || h.round !== round) throw new Error('Zuerst stellt die Heimmannschaft auf.');\n  if (!Array.isArray(rows) || rows.length !== 4) throw new Error('Bitte alle 4 Partien aufstellen.');\n  const all = rows.map((r, k) => ({ home: h.rows[k].home, away: r.away, table: h.rows[k].table }));\n  lineup(L, fid, round, all, [false, !!(Array.isArray(short) && short[1])]);\n  delete d.hidden;\n}\n// Für alle Seiten, Fernseher und Tablets: verdeckte Heimnamen entfernen (nur Durchgang und Tische bleiben)\nfunction publicView(L) {\n  const days = L && L.days || {};\n  if (!Object.values(days).some(d => d.hidden)) return L;\n  const out = {};\n  Object.entries(days).forEach(([k, d]) => { out[k] = d.hidden ? Object.assign({}, d, { hidden: { round: d.hidden.round, tables: d.hidden.rows.map(r => r.table) } }) : d; });\n  return Object.assign({}, L, { days: out });\n}\n\n// --- Mannschaft nur zu dritt (STO HPBV 2.2.8 (2)/(3), 2.2.13.1, Sportprogramm Pool 1.3 f) ---\n// Kreis- bis Verbandsliga: In Hin- und Rückrunde wird die jeweils letzte Partie gestrichen und für die\n// Mannschaft mit vier Spielern als spiellos gewonnen gewertet. Treten beide zu dritt an, bekommt jede\n// Mannschaft eine der beiden Partien (hier: Hinrunde Heim, Rückrunde Gast). Oberliga: nicht erlaubt.\nconst LAST = [3, 7];\nconst isStruck = (d, m) => LAST.includes(m.idx) && (d.short || []).some(Boolean);\nfunction forfeitWinner(d, m) {\n  const sh = d.short || [false, false];\n  if (sh[0] && sh[1]) return m.idx === 3 ? 0 : 1;\n  return sh[0] ? 1 : 0;\n}\n// Gestrichene Partien eintragen, solange sie noch nicht gespielt werden\nfunction applyShort(d) {\n  if (!(d.short || []).some(Boolean)) return;\n  for (const m of list(d)) {\n    if (!LAST.includes(m.idx) || E.ACTIVE.includes(m.status) || (m.status === 'done' && !m.forfeit)) continue;\n    const w = forfeitWinner(d, m), sc = [0, 0]; sc[w] = m.race;\n    Object.assign(m, { status: 'done', forfeit: true, winner: w, score: sc, table: null, want: null,\n      p: [d.short[0] ? '— (zu dritt)' : (m.p[0] || 'spiellos'), d.short[1] ? '— (zu dritt)' : (m.p[1] || 'spiellos')] });\n  }\n}\nfunction setShort(d, k, run = true) {\n  if (d.klasse === 'OL') throw new Error('In der Oberliga muss eine Mannschaft vollständig (mit vier Spielern) antreten. Sonst gilt die Begegnung als nicht angetreten (0:8).');\n  const live = list(d).find(m => LAST.includes(m.idx) && E.ACTIVE.includes(m.status));\n  if (live) throw new Error(`Partie ${live.idx + 1} läuft gerade. Erst vom Tisch nehmen.`);\n  d.short = d.short || [false, false];\n  d.short[k] = true;\n  if (run) { applyShort(d); update(d); }\n}\n\n// Partien auf ihre gewählten Tische setzen, sobald der Tisch frei ist (busy = Tische, die anderswo belegt sind)\nfunction assign(d, busy) {\n  if (d.stage === 'done') return;\n  const used = new Set(busy);\n  for (const m of list(d)) if (E.ACTIVE.includes(m.status)) used.add(m.table);\n  for (const m of list(d)) {\n    if (m.status !== 'ready' || used.has(m.want)) continue;\n    m.status = 'called'; m.table = m.want; m.calledAt = Date.now(); used.add(m.table);\n  }\n}\n\n// Stand: Punkte (je Partie 1), Spiele (Summe aus 8-/9-/10-Ball; 14.1-Bälle zählen nicht)\nfunction totals(d) {\n  const t = { pkt: [0, 0], sp: [0, 0], done: 0 };\n  for (const m of list(d)) {\n    if (m.status !== 'done') continue;\n    t.done++; t.pkt[m.winner]++;\n    if (m.disc !== '14.1') { t.sp[0] += m.score[0]; t.sp[1] += m.score[1]; }\n  }\n  return t;\n}\n\nfunction update(d) {\n  const ms = list(d);\n  if (ms.every(m => m.status === 'done')) { d.stage = 'done'; d.finishedAt = d.finishedAt || Date.now(); }\n  else if (d.stage === 'running' && ms.filter(m => m.round === d.round).every(m => m.status === 'done') && d.round === 1) d.stage = 'lineup';\n}\n\nfunction findMatch(L, id) {\n  for (const d of Object.values(L.days || {})) if (d.matches[id]) return d;\n  return null;\n}\n\nfunction addFixture(L, a) {\n  const tm = team(L, a.team);\n  if (!tm) throw new Error('Mannschaft wählen.');\n  const date = clean(a.date, 10), away = clean(a.away, 60);\n  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(date) || !away) throw new Error('Datum und Gegner eintragen.');\n  const id = 'x' + Date.now().toString(36);\n  L.fixtures.push({ id, team: tm.id, date, spieltag: null, home: tm.name, away, result: '' });\n  return id;\n}\n\nfunction reset(L, fid) { delete L.days[fid]; }\n\n\n// --- Zusammenspiel mit dem Server-Zustand {current, liga} (Server und Demo nutzen dasselbe) ---\nconst activeTables = t => (t ? Object.values(t.matches).filter(m => E.ACTIVE.includes(m.status)).map(m => m.table) : []);\nconst running = state => (state.current && state.current.stage !== 'done' ? state.current : null);\n// Tische, die gerade durch Ligapartien belegt sind (für ein neues Turnier)\nconst busyTables = state => activeDays(state.liga || {}).flatMap(activeTables);\n\n// Tische zwischen Turnier und Ligaspieltagen abstimmen: niemand bekommt einen Tisch, der anderswo belegt ist\nfunction sync(state) {\n  const days = activeDays(state.liga || {});\n  const cur = running(state);\n  if (cur) { cur.extraBusy = days.flatMap(activeTables); E.assignTables(cur); }\n  for (const d of days) assign(d, activeTables(cur).concat(days.filter(x => x !== d).flatMap(activeTables)));\n}\n\n// Fertiger Spieltag: Ergebnis (Punkte) in den Spielplan schreiben\nfunction finishDay(L, d) {\n  if (d.stage !== 'done') return;\n  const f = fixture(L, d.fid);\n  const tt = totals(d);\n  if (f) f.result = `${tt.pkt[0]}:${tt.pkt[1]}`;\n}\n\n// Aktionen des Spielführers (Turnierleitung, mit PIN)\nfunction admin(state, msg) {\n  const L = state.liga, a = msg.a;\n  if (a === 'ligaStart') start(L, msg.fid);\n  else if (a === 'ligaLineupHome') lineupHome(L, msg.fid, msg.round, msg.rows, msg.short);\n  else if (a === 'ligaLineup') { const d = dayOf(L, msg.fid); lineupGuest(L, msg.fid, msg.round, msg.rows, msg.short); if (d) finishDay(L, d); }\n  else if (a === 'ligaLineupHomeReset') { const d = dayOf(L, msg.fid); if (d && d.hidden) { delete d.hidden; update(d); } }\n  else if (a === 'ligaShort') { // Mannschaft tritt nur mit drei Spielern an (z. B. 4. Spieler nicht erschienen)\n    const d = dayOf(L, msg.fid);\n    if (!d) throw new Error('Spieltag nicht gestartet.');\n    setShort(d, +msg.side === 1 ? 1 : 0); finishDay(L, d);\n  }\n  else if (a === 'ligaReset') {\n    const d = L.days[msg.fid];\n    if (d && Object.values(d.matches).some(m => E.ACTIVE.includes(m.status))) throw new Error('Es laufen noch Partien an den Tischen. Erst vom Tisch nehmen.');\n    reset(L, msg.fid);\n  } else if (a === 'ligaFixture') addFixture(L, msg);\n  else if (a === 'ligaTable') { // Tisch einer wartenden Partie ändern\n    const d = findMatch(L, msg.id), m = d && d.matches[msg.id], tb = +msg.table;\n    if (!m || m.status !== 'ready') throw new Error('Nur wartende Partien können umgesetzt werden.');\n    if (!(tb >= 1 && tb <= d.tables)) throw new Error('Bitte einen Tisch 1–' + d.tables + ' wählen.');\n    m.want = tb;\n  } else if (a === 'ligaResult' || a === 'ligaRecall') {\n    const d = findMatch(L, msg.id), m = d && d.matches[msg.id];\n    if (!m || !m.p[0]) throw new Error('Diese Partie ist noch nicht aufgestellt.');\n    E.adminAction(d, Object.assign({}, msg, { a: a === 'ligaResult' ? 'result' : 'recall' }));\n    update(d); finishDay(L, d);\n  } else throw new Error('Unbekannte Aktion.');\n}\n\n// Gehört die Aktion zur Mannschaft des Spielführers? (team = Mannschafts-ID, z. B. g3)\nfunction teamOf(L, msg) {\n  if (msg.a === 'ligaFixture') return msg.team || null;\n  if (msg.fid) { const f = fixture(L, msg.fid); return f ? f.team : null; }\n  if (msg.id) {\n    const d = findMatch(L, msg.id) || Object.values(L.days || {}).find(x => x.id === msg.id);\n    const f = d && fixture(L, d.fid); return f ? f.team : null;\n  }\n  return null;\n}\nconst allowed = (state, team, msg) => !!team && teamOf(state.liga || {}, msg) === team;\n\n// Aktion eines Tisch-Tablets; true, wenn sie zu einer Ligapartie gehörte\nfunction table(state, msg) {\n  const d = findMatch(state.liga || {}, msg.id);\n  if (!d) return false;\n  E.tableAction(d, msg); update(d); finishDay(state.liga, d);\n  return true;\n}\n\nmodule.exports = { publicView, lineupHome, lineupGuest, passNr, setShort, applyShort, isStruck, sync, admin, table, allowed, teamOf, busyTables, DISC, ZIEL, init, start, lineup, assign, totals, update, findMatch, activeDays, addFixture, reset, list, discName };\n");
const SU=load("'use strict';\n// Online-Anmeldung: Ausschreibungen, Selbst-Anmeldung der Spieler ohne Konto, Abmeldung mit Code.\n// Kontaktdaten sieht nur die Turnierleitung; öffentlich erscheinen nur Name und Verein.\nconst crypto = require('node:crypto');\n\nconst clean = (s, max) => String(s ?? '').replace(/[\\u0000-\\u001f<>]/g, '').replace(/\\s+/g, ' ').trim().slice(0, max);\nconst hash = s => crypto.createHash('sha256').update(String(s)).digest('hex');\nconst today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' }); // JJJJ-MM-TT\n\nfunction isOpen(s) {\n  return s.open && (!s.deadline || today() <= s.deadline) && (!s.max || s.entries.length < s.max);\n}\n\nfunction publicView(list) {\n  return list.map(s => ({\n    id: s.id, name: s.name, date: s.date, time: s.time, deadline: s.deadline, disc: s.disc, mode: s.mode,\n    max: s.max, info: s.info, fee: s.fee, open: s.open, accepting: isOpen(s),\n    entries: s.entries.map(e => ({ id: e.id, name: e.name, club: e.club })),\n  }));\n}\n\nfunction adminView(list) {\n  return list.map(s => Object.assign(publicView([s])[0], {\n    entries: s.entries.map(e => ({ id: e.id, name: e.name, club: e.club, email: e.email || '', phone: e.phone || '', online: !!e.online, at: e.at })),\n  }));\n}\n\nfunction create(list, cfg) {\n  const name = clean(cfg.name, 80);\n  if (!name) throw new Error('Bitte einen Namen für die Ausschreibung eintragen.');\n  const s = {\n    id: 's' + crypto.randomBytes(5).toString('hex'), name,\n    date: clean(cfg.date, 10), time: clean(cfg.time, 5), deadline: clean(cfg.deadline, 10),\n    disc: ['8', '9', '10', '14.1', 'multi', 'multiL'].includes(cfg.disc) ? cfg.disc : '9',\n    mode: ['groups', 'double', 'double2', 'ko', 'sudden'].includes(cfg.mode) ? cfg.mode : 'double',\n    max: Math.max(0, Math.min(256, +cfg.max || 0)), fee: clean(cfg.fee, 40), info: clean(cfg.info, 500),\n    open: true, entries: [], createdAt: Date.now(),\n  };\n  list.unshift(s);\n  return s;\n}\n\n// Selbst-Anmeldung ohne Konto: Name, Verein, Telefon oder E-Mail (eins reicht).\n// Der Spieler bekommt einen kurzen Abmelde-Code; das Gerät merkt sich die Anmeldung.\nconst CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // ohne 0/O, 1/I/L\nconst newCode = () => Array.from({ length: 6 }, () => CODE_CHARS[crypto.randomInt(0, CODE_CHARS.length)]).join('');\nconst normCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');\nconst validEmail = e => /^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(e);\nconst normPhone = p => clean(p, 30).replace(/[^\\d+ ()/-]/g, '');\n\nfunction register(list, msg) {\n  const s = list.find(x => x.id === msg.sid);\n  if (!s) throw new Error('Diese Ausschreibung gibt es nicht mehr.');\n  const name = clean(msg.name, 40), club = clean(msg.club, 60), email = clean(msg.email, 120).toLowerCase(), phone = normPhone(msg.phone);\n  if (name.length < 3 || !/\\s/.test(name)) throw new Error('Bitte Vor- und Nachnamen eintragen.');\n  if (!email && phone.replace(/\\D/g, '').length < 6) throw new Error('Bitte Telefonnummer oder E-Mail-Adresse eintragen, damit die Turnierleitung dich bei Änderungen erreicht.');\n  if (email && !validEmail(email)) throw new Error('Die E-Mail-Adresse sieht nicht richtig aus.');\n  if (!msg.consent) throw new Error('Bitte der Veröffentlichung deines Namens zustimmen.');\n  if (!s.open) throw new Error('Die Anmeldung ist geschlossen.');\n  if (s.deadline && today() > s.deadline) throw new Error('Der Meldeschluss ist vorbei.');\n  if (s.max && s.entries.length >= s.max) throw new Error('Das Teilnehmerfeld ist voll.');\n  if (s.entries.some(e => e.name.toLowerCase() === name.toLowerCase())) throw new Error(`„${name}“ ist schon angemeldet.`);\n  const code = newCode();\n  const e = { id: 'e' + crypto.randomBytes(5).toString('hex'), name, club, email, phone, tokenHash: hash(s.id + ':' + code), online: true, at: Date.now() };\n  s.entries.push(e);\n  return { sid: s.id, eid: e.id, code, entry: e, tournament: s };\n}\n\n// Abmelden mit dem Abmelde-Code (das Gerät schickt ihn automatisch mit, sonst eintippen)\nfunction cancel(list, msg) {\n  const s = list.find(x => x.id === msg.sid);\n  if (!s) throw new Error('Diese Ausschreibung gibt es nicht mehr.');\n  const h = hash(s.id + ':' + normCode(msg.code));\n  const e = s.entries.find(x => x.tokenHash && x.tokenHash === h && (!msg.eid || x.id === msg.eid));\n  if (!e) throw new Error(msg.eid && s.entries.some(x => x.id === msg.eid) ? 'Der Abmelde-Code stimmt nicht.' : 'Zu diesem Abmelde-Code gibt es keine Anmeldung.');\n  s.entries = s.entries.filter(x => x !== e);\n  return { tournament: s, entry: e };\n}\n\n// Datensparsamkeit: eine Woche nach dem Turnier werden Telefon und E-Mail gelöscht.\nfunction purgeContacts(list, now = Date.now()) {\n  let n = 0;\n  for (const s of list) {\n    const day = s.date || (s.createdAt ? new Date(s.createdAt + 60 * 86400000).toISOString().slice(0, 10) : '');\n    if (!day || now < new Date(day + 'T00:00:00Z').getTime() + 8 * 86400000) continue;\n    for (const e of s.entries) if (e.email || e.phone) { e.email = ''; e.phone = ''; n++; }\n  }\n  return n;\n}\n\nfunction adminAction(list, a) {\n  const s = list.find(x => x.id === a.sid);\n  if (a.a === 'signupCreate') return create(list, a.cfg || {});\n  if (!s) throw new Error('Ausschreibung nicht gefunden.');\n  switch (a.a) {\n    case 'signupToggle': s.open = !s.open; break;\n    case 'signupRemove': s.entries = s.entries.filter(e => e.id !== a.eid); break;\n    case 'signupAdd': { // Nachmeldung durch die Turnierleitung\n      const name = clean(a.name, 40);\n      if (!name) throw new Error('Bitte einen Namen eintragen.');\n      if (s.entries.some(e => e.name.toLowerCase() === name.toLowerCase())) throw new Error(`„${name}“ ist schon angemeldet.`);\n      s.entries.push({ id: 'e' + crypto.randomBytes(5).toString('hex'), name, club: clean(a.club, 60), email: clean(a.email, 120), phone: clean(a.phone, 30), tokenHash: '', at: Date.now() });\n      break;\n    }\n    case 'signupDelete': list.splice(list.indexOf(s), 1); break;\n    default: throw new Error('Unbekannte Aktion.');\n  }\n}\n\nmodule.exports = { publicView, adminView, register, cancel, adminAction, isOpen, purgeContacts, normCode };\n");
const KA=load("'use strict';\n// Turnierkasse (Wunsch des Vereins, 11.12.2026):\n// - je Spieler „bezahlt“ abhaken\n// - Preisgeld = (Startgeld − Jackpot-Anteil) × zahlende Spieler, voll ausgeschüttet: 40 / 30 / 15 / 15 %\n// - Jackpot: je zahlendem Spieler der Jackpot-Anteil dazu; je volle 50 € wird ein Spieler gezogen.\n//   Geknackt → nächstes Turnier beginnt mit 50 €, sonst mit dem ganzen Betrag. Der Stand liegt\n//   turnierübergreifend in state.jackpot und wird mit stand.json gespeichert.\n// Die Kasse ist nicht öffentlich: publicState() gibt t.kasse nicht heraus.\n\nconst PCT = [40, 30, 15, 15];\nconst STEP = 50;          // je volle 50 € ein Spieler\nconst RESTART = 50;       // Start nach dem Knacken\nconst START = 300;        // Stand beim Einführen (Dezember 2026)\nconst DEFAULT_FEE = 15, DEFAULT_JP = 2;\n\nconst euro = v => Math.max(0, Math.min(100000, Math.round((+v || 0) * 100) / 100));\nconst clean = (s, max) => String(s ?? '').replace(/[\\u0000-\\u001f<>]/g, '').trim().slice(0, max);\n\nfunction jackpot(state) {\n  if (!state.jackpot || typeof state.jackpot.amount !== 'number') state.jackpot = { amount: START, log: [] };\n  state.jackpot.log = state.jackpot.log || [];\n  return state.jackpot;\n}\nfunction kasse(t) {\n  if (!t.kasse) t.kasse = { fee: DEFAULT_FEE, jp: DEFAULT_JP, paid: {}, round: true, draw: null };\n  return t.kasse;\n}\n// Vor dem Turnier (noch nicht ausgelost): eigene Kassenliste auf dem Server, wird beim Auslosen übernommen\nfunction next(state) {\n  if (!state.kasseNext) state.kasseNext = { fee: DEFAULT_FEE, jp: DEFAULT_JP, paid: {}, round: true, draw: null, names: [] };\n  state.kasseNext.names = state.kasseNext.names || [];\n  return state.kasseNext;\n}\n// Ziel der Kasse: laufendes Turnier, sonst die Liste für das nächste Turnier (pre)\nfunction target(state) {\n  if (state.current) return { t: state.current, pre: false };\n  const k = next(state);\n  return { t: { players: k.names, kasse: k }, pre: true };\n}\n// Beim Auslosen: Häkchen und Startgeld ins neue Turnier übernehmen\nfunction attach(state, t) {\n  const k = state.kasseNext;\n  if (!k || !t) return;\n  const paid = {};\n  (t.players || []).forEach(p => { if (k.paid[p]) paid[p] = true; });\n  t.kasse = { fee: k.fee, jp: k.jp, paid, round: k.round, draw: null };\n  delete state.kasseNext;\n}\nconst people = t => (t.players || []).filter(p => p && p !== '__FREILOS__');\nconst paidList = t => people(t).filter(p => kasse(t).paid[p]);\n\n// Preisgeld ausrechnen; mit round: ganze Euro, der Rest (Cent) geht an Platz 1 → Summe = Topf\nfunction prizes(pool, round) {\n  const raw = PCT.map(x => pool * x / 100);\n  if (!round) return raw.map(v => Math.round(v * 100) / 100);\n  const out = raw.map(Math.floor);\n  out[0] += Math.round((pool - out.reduce((a, b) => a + b, 0)) * 100) / 100;\n  return out;\n}\nfunction calc(state, t) {\n  const k = kasse(t), jp = jackpot(state), n = paidList(t).length;\n  const fee = k.fee, part = Math.min(k.jp, k.fee);\n  const income = fee * n, toJp = part * n, pool = Math.round((income - toJp) * 100) / 100;\n  // Nach der Auslosung gilt der Betrag von damals (Häkchen danach ändern den Jackpot nicht mehr)\n  const before = k.draw ? k.draw.before : jp.amount;\n  const total = k.draw ? k.draw.total : Math.round((before + toJp) * 100) / 100;\n  return { n, players: people(t).length, fee, part, income, toJp, pool, prizes: prizes(pool, k.round), pct: PCT,\n    before, total, draws: Math.floor(total / STEP), step: STEP, restart: RESTART };\n}\nfunction view(state) {\n  const { t, pre } = target(state), jp = jackpot(state);\n  return { t: 'kasse', pre, done: !pre && !!(t.champion || t.stage === 'done'), name: pre ? '' : t.name, jackpot: { amount: jp.amount, log: jp.log.slice(0, 30) }, kasse: kasse(t), calc: calc(state, t), players: people(t) };\n}\n\nfunction shuffle(a, rnd) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }\n\n// Aktionen der Turnierleitung; boss = Admin-PIN (nur der darf den Jackpot-Stand von Hand korrigieren)\nfunction action(state, msg, boss, rnd = Math.random) {\n  const a = msg.a, jp = jackpot(state);\n  if (a === 'kasse') return view(state);\n  if (a === 'kasseJackpotSet') {\n    if (!boss) throw new Error('Den Jackpot-Stand ändert nur der Admin (Vorstand).');\n    const t = state.current;\n    if (t && t.kasse && t.kasse.draw && !t.kasse.draw.result) throw new Error('Erst die laufende Jackpot-Auslosung abschließen.');\n    const v = euro(msg.amount);\n    jp.log.unshift({ at: Date.now(), kind: 'set', from: jp.amount, next: v });\n    jp.amount = v;\n    return view(state);\n  }\n  const { t, pre } = target(state);\n  const k = kasse(t);\n  if (pre && /^kasse(Draw|DrawReset|Result|ResultUndo)$/.test(a)) throw new Error('Den Jackpot erst auslosen, wenn das Turnier ausgelost ist.');\n  if (a === 'kasseNames') {\n    if (!pre) throw new Error('Das Turnier ist schon ausgelost. Spieler kommen über „Neues Turnier“ dazu.');\n    const add = (Array.isArray(msg.names) ? msg.names : []).map(x => clean(x, 80)).filter(x => x && x !== '__FREILOS__');\n    const list = msg.replace ? [] : k.names.slice();\n    for (const n of add) if (!list.some(x => x.toLowerCase() === n.toLowerCase())) list.push(n);\n    if (list.length > 128) throw new Error('Höchstens 128 Spieler.');\n    k.names.splice(0, k.names.length, ...list);\n    Object.keys(k.paid).forEach(n => { if (!list.includes(n)) delete k.paid[n]; });\n  } else if (a === 'kasseNameDel') {\n    if (!pre) throw new Error('Das Turnier ist schon ausgelost.');\n    const n = clean(msg.name, 80), i = k.names.indexOf(n);\n    if (i >= 0) k.names.splice(i, 1);\n    delete k.paid[n];\n  } else if (a === 'kasseFee') {\n    if (k.draw) throw new Error('Nach der Jackpot-Auslosung lässt sich das Startgeld nicht mehr ändern.');\n    k.fee = euro(msg.fee); k.jp = Math.min(euro(msg.jp), k.fee);\n  } else if (a === 'kasseRound') {\n    k.round = !!msg.round;\n  } else if (a === 'kassePaid') {\n    const p = clean(msg.name, 80);\n    if (!people(t).includes(p)) throw new Error('Diesen Spieler gibt es im Turnier nicht.');\n    if (msg.paid) k.paid[p] = true; else delete k.paid[p];\n  } else if (a === 'kasseAllPaid') {\n    k.paid = {};\n    if (msg.paid) people(t).forEach(p => { k.paid[p] = true; });\n  } else if (a === 'kasseDraw') {\n    if (k.draw && k.draw.result) throw new Error('Der Jackpot ist für dieses Turnier schon abgeschlossen.');\n    const c = calc(state, Object.assign({}, t, { kasse: Object.assign({}, k, { draw: null }) }));\n    const pool = paidList(t);\n    if (!pool.length) throw new Error('Noch niemand hat bezahlt.');\n    if (c.draws < 1) throw new Error('Im Jackpot sind weniger als 50 €, es wird niemand gezogen.');\n    k.draw = { at: Date.now(), before: c.before, add: c.toJp, total: c.total, names: shuffle(pool.slice(), rnd).slice(0, c.draws), result: null, winner: '' };\n  } else if (a === 'kasseDrawReset') {\n    if (k.draw && k.draw.result) throw new Error('Erst „Rückgängig“, dann neu auslosen.');\n    k.draw = null;\n  } else if (a === 'kasseResult') {\n    const d = k.draw;\n    if (!d) throw new Error('Erst die Jackpot-Spieler auslosen.');\n    if (d.result) throw new Error('Das Ergebnis ist schon eingetragen.');\n    const cracked = !!msg.cracked, w = clean(msg.winner, 80);\n    if (cracked && !d.names.includes(w)) throw new Error('Bitte einen der gezogenen Spieler wählen.');\n    d.result = cracked ? 'cracked' : 'open'; d.winner = cracked ? w : '';\n    d.prev = jp.amount;\n    jp.amount = cracked ? RESTART : d.total;\n    jp.log.unshift({ at: Date.now(), kind: 'turnier', tid: t.id, name: t.name, total: d.total, cracked, winner: d.winner, next: jp.amount });\n  } else if (a === 'kasseResultUndo') {\n    const d = k.draw;\n    if (!d || !d.result) throw new Error('Es gibt nichts zurückzunehmen.');\n    jp.amount = d.prev;\n    const i = jp.log.findIndex(x => x.kind === 'turnier' && x.tid === t.id);\n    if (i >= 0) jp.log.splice(i, 1);\n    d.result = null; d.winner = ''; delete d.prev;\n  } else throw new Error('Unbekannte Aktion.');\n  return view(state);\n}\n\n// Für den öffentlichen Stand: Kasse (wer bezahlt hat) entfernen\nconst publicTournament = t => { if (!t || !t.kasse) return t; const c = Object.assign({}, t); delete c.kasse; return c; };\n\nmodule.exports = { action, view, attach, calc, prizes, publicTournament, jackpot, PCT, STEP, RESTART, START };\n");
const MAIL=load("'use strict';\n// E-Mail-Versand. Ohne SMTP-Einstellungen landen die Mails nur im „Postausgang“,\n// den die Turnierleitung sehen kann (zum Testen, bevor der Vereins-Mailserver steht).\nconst SMTP_HOST = process.env.SMTP_HOST || '';\nconst FROM = process.env.MAIL_FROM || process.env.SMTP_USER || 'turnier@localhost';\nconst PUBLIC_URL = (process.env.PUBLIC_URL || (process.env.DOMAIN ? 'https://' + process.env.DOMAIN : '')).replace(/\\/$/, '');\n\nlet transport = null;\nif (SMTP_HOST) {\n  const nodemailer = require('nodemailer');\n  transport = nodemailer.createTransport({\n    host: SMTP_HOST,\n    port: +process.env.SMTP_PORT || 587,\n    secure: process.env.SMTP_SECURE === 'true',\n    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,\n  });\n}\n\nconst outbox = []; // die letzten Mails (ohne SMTP: alle, mit SMTP: nur Fehlversuche)\n\nasync function send(mail) {\n  const entry = Object.assign({ at: Date.now(), status: transport ? 'wird gesendet' : 'nicht versendet (kein Mailserver eingerichtet)' }, mail);\n  if (!transport) {\n    outbox.unshift(entry); outbox.length = Math.min(outbox.length, 50);\n    console.log(`[Mail] an ${mail.to}: ${mail.subject}`);\n    return entry;\n  }\n  try {\n    await transport.sendMail({ from: FROM, to: mail.to, subject: mail.subject, text: mail.text });\n    entry.status = 'versendet';\n  } catch (e) {\n    entry.status = 'Fehler: ' + e.message;\n    outbox.unshift(entry); outbox.length = Math.min(outbox.length, 50);\n    console.error('[Mail] Fehler', e.message);\n  }\n  return entry;\n}\n\nconst signature = '\\n\\nSportliche Grüße\\nPBC Gelnhausen e.V.';\nconst link = p => (PUBLIC_URL ? PUBLIC_URL + p : '');\nconst fmtDate = d => (d ? new Date(d + 'T12:00:00').toLocaleDateString('de-DE') : '');\n\nconst templates = {\n  signedUp: (name, t, token) => ({\n    subject: `Anmeldung bestätigt: ${t.name}`,\n    text: `Hallo ${name},\\n\\ndu bist angemeldet für:\\n${t.name}${t.date ? '\\n' + fmtDate(t.date) + (t.time ? ', ' + t.time + ' Uhr' : '') : ''}\\n\\nDein Abmelde-Code: ${token}\\n\\nAbmelden kannst du dich jederzeit auf der Anmeldeseite${link('/anmeldung') ? ':\\n' + link('/anmeldung') : '.'}\\nAuf dem Gerät, mit dem du dich angemeldet hast, reicht ein Tipp, sonst gibst du dort diesen Code ein.\\n\\nDeine Telefonnummer und E-Mail-Adresse sieht nur die Turnierleitung. Eine Woche nach dem Turnier werden sie gelöscht.${signature}`,\n  }),\n  cancelled: (name, t) => ({\n    subject: `Abmeldung: ${t.name}`,\n    text: `Hallo ${name},\\n\\ndu bist vom Turnier „${t.name}“ abgemeldet.${signature}`,\n  }),\n};\n\nmodule.exports = { send, templates, outbox, configured: () => !!transport };\n");
const ST=load("'use strict';\n// YouTube-Livestreams je Tisch: Die Turnierleitung trägt pro Tisch einen Link ein,\n// gespeichert wird nur die Video-ID (11 Zeichen). Die Seite /live bettet sie ein.\nconst MAX_TABLES = 12;\n\n// Akzeptiert die üblichen Formen: watch?v=ID, youtu.be/ID, /live/ID, /embed/ID,\n// studio.youtube.com/video/ID/livestreaming oder nur die ID. Leer = kein Stream.\nfunction videoId(input) {\n  const s = String(input ?? '').trim();\n  if (!s) return '';\n  if (/^[\\w-]{11}$/.test(s)) return s;\n  let u;\n  try { u = new URL(/^https?:\\/\\//i.test(s) ? s : 'https://' + s); } catch { u = null; }\n  if (u && /(^|\\.)(youtube\\.com|youtube-nocookie\\.com|youtu\\.be)$/i.test(u.hostname)) {\n    const v = u.searchParams.get('v');\n    if (v && /^[\\w-]{11}$/.test(v)) return v;\n    const m = u.pathname.match(/^\\/(?:live\\/|embed\\/|shorts\\/|video\\/)?([\\w-]{11})(?:\\/|$)/);\n    if (m) return m[1];\n  }\n  throw new Error(`„${s.slice(0, 60)}“ ist kein YouTube-Link. Bitte den Link zum Livestream eintragen (z. B. https://youtube.com/live/…).`);\n}\n\n// links: { \"1\": \"https://…\", \"2\": \"\", … } → { \"1\": \"ID\", … } (nur Tische mit Stream)\nfunction set(links) {\n  const out = {};\n  for (const [k, v] of Object.entries(links || {})) {\n    const nr = +k;\n    if (!Number.isInteger(nr) || nr < 1 || nr > MAX_TABLES) continue;\n    const id = videoId(v);\n    if (id) out[nr] = id;\n  }\n  return out;\n}\n\nmodule.exports = { videoId, set };\n");
const KEY='pbc-demo-stand',PIN='1234';
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY))||null}catch(e){return null}};
let state=read()||{current:null,archive:[],signups:[]};state.signups=state.signups||[];delete state.players;LG.init(state);
const ch='BroadcastChannel' in window?new BroadcastChannel('pbc-demo'):null;
let listener=null;
const pub=()=>({streams:state.streams||{},current:KA.publicTournament(state.current),archive:state.archive.map(t=>({id:t.id,name:t.name,disc:t.disc,mode:t.mode,champion:t.champion,createdAt:t.createdAt,players:t.players.length})),signups:SU.publicView(state.signups),liga:LG.publicView(state.liga),tableKeyRequired:false});
function emit(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}if(ch)ch.postMessage('neu');listener&&listener({t:'state',state:JSON.parse(JSON.stringify(pub()))})}
if(ch)ch.onmessage=()=>{state=read()||state;listener&&listener({t:'state',state:JSON.parse(JSON.stringify(pub()))})};
window.addEventListener('storage',e=>{if(e.key===KEY){state=read()||state;listener&&listener({t:'state',state:pub()})}});
function ligaPins(){state.demoPins=state.demoPins||{};state.demoOwn=state.demoOwn||{};const P={};
  (state.liga.teams||[]).forEach((t,i)=>{if(!state.demoPins[t.id]){state.demoPins[t.id]=String(1001+i);state.demoOwn[t.id]=true}P[t.id]=state.demoPins[t.id]});return P}
// Demo: erfundene Mannschaftspässe (auf dem Server kommen sie aus VeVeTo)
const DVOR='Anna,Ben,Carla,David,Emil,Finn,Greta,Hanna,Ida,Jonas,Karl,Lea,Moritz,Nora,Oskar,Paula,Rosa,Samuel,Tilda,Ulf'.split(','),DNACH='Albers,Brandt,Conrad,Dorn,Eckert,Falk,Gerber,Hagen,Iske,Jansen,Kessler,Lorenz,Marx,Nolte,Ohm,Pohl,Rauch,Seidel,Thiel,Vogt'.split(',');
function demoPass(force){const L=state.liga;L.pass=L.pass||{};Object.values(L.days||{}).filter(d=>d.stage!=='done').forEach(d=>[d.home,d.away].forEach(n=>{
  if(L.pass[n]&&!force)return;let h=0;for(const c of n)h=(h*31+c.charCodeAt(0))>>>0;
  const list=Array.from({length:6},(_,i)=>({name:DVOR[(h+i*7)%20]+' '+DNACH[((h>>>3)+i)%20],nr:10000+(h%80000)+i*13}));
  L.pass[n]={at:Date.now(),list:list.sort((a,b)=>a.name.localeCompare(b.name,'de'))}}))}
function handle(m){
  // Turnierleitung: Name + PIN. Admin 1234, Demo-Person Erika Beispiel mit eigener PIN 200100.
  // Neu angelegte Personen bekommen eine Start-PIN und wählen bei der ersten Anmeldung eine eigene.
  state.demoStaff=state.demoStaff||[{id:'d1',name:'Erika Beispiel',role:'Sportwart',pin:'200100',own:true,on:true,liga:true,last:0}];
  state.demoStaff.forEach(x=>{if(x.pin==='2001'){x.pin='200100';x.own=true}});
  const weak=p=>{if(!/^[0-9]{6}$/.test(p))return 'Die PIN muss genau 6 Ziffern haben.';const d=[...p].map(Number),st=d.slice(1).map((x,i)=>(x-d[i]+10)%10);
    if(new Set(d).size===1||st.every(s=>s===1)||st.every(s=>s===9)||p.slice(0,2).repeat(3)===p||p.slice(0,3).repeat(2)===p)return 'Diese PIN ist zu leicht zu erraten. Bitte eine andere.';return ''};
  const who=()=>{const p=String(m.pin||''),w=String(m.who||'admin');
    if(w==='admin'){if(p===PIN)return{role:'admin',id:'admin',name:'Admin',job:'Vorstand'};throw new Error('Falsche PIN. In der Demo: Admin-PIN 1234.')}
    const x=state.demoStaff.find(s=>s.id===w&&s.on);if(x&&x.pin===p)return{role:'staff',id:x.id,name:x.name,job:x.role,must:!x.own,x};
    throw new Error('Falsche PIN. In der Demo: Erika Beispiel 200100.')};
  const MUST='Bitte zuerst eine eigene PIN wählen.';
  const pin=()=>{const w=who();if(w.must)throw new Error(MUST);if(w.role!=='admin'&&/^(staff|verein|liga)/.test(String(m.a||'')))throw new Error('Das darf nur der Admin (Vorstand).');return w};
  const staffPub=()=>state.demoStaff.map(x=>Object.assign({},x,{pin:x.own?null:x.pin}));
  if(m.t==='auth'){const w=who();if(w.x){w.x.last=Date.now();emit()}return{t:'auth',ok:true,role:w.role,id:w.id,name:w.name,job:w.job,must:!!w.must,liga:w.role==='admin'||!!(w.x&&w.x.liga)}}
  if(m.t==='leitNames')return{t:'leitNames',list:state.demoStaff.filter(x=>x.on).map(x=>({id:x.id,name:x.name,role:x.role}))};
  if(m.t==='pinSet'){const neu=String(m.neu||''),e=weak(neu);
    if(m.kind==='liga'){const P=ligaPins(),t=String(m.who||'');if(t==='admin'||!P[t]||P[t]!==String(m.pin||''))throw new Error('Falsche PIN.');if(e)throw new Error(e);if(neu===P[t])throw new Error('Bitte eine andere PIN als die Start-PIN wählen.');state.demoPins[t]=neu;state.demoOwn[t]=true;emit();return{t:'ok'}}
    if(String(m.who||'admin')==='admin')throw new Error('Die Admin-PIN wird in der Server-Einstellung ADMIN_PIN festgelegt.');
    const w=who();if(e)throw new Error(e);if(neu===w.x.pin)throw new Error('Bitte eine andere PIN als die bisherige wählen.');w.x.pin=neu;w.x.own=true;emit();return{t:'ok'}}
  if(m.t==='admin'&&String(m.a).startsWith('staff')){pin();const S=state.demoStaff,g=()=>{const x=S.find(s=>s.id===m.id);if(!x)throw new Error('Person nicht gefunden.');return x};
    const start=()=>String(300000+Math.floor(Math.random()*600000));
    if(m.a==='staffAdd'){const n=String(m.name||'').trim();if(!n)throw new Error('Bitte einen Namen eingeben.');S.push({id:'d'+Date.now(),name:n,role:String(m.role||''),pin:start(),own:false,on:true,last:0})}
    else if(m.a==='staffToggle'){const x=g();x.on=!x.on}else if(m.a==='staffLiga'){const x=g();x.liga=!x.liga}else if(m.a==='staffPin'){const x=g();x.pin=start();x.own=false}else if(m.a==='staffDel'){g();state.demoStaff=S.filter(s=>s.id!==m.id)}
    emit();return{t:'staff',list:staffPub()}}
  const mail=(to,t)=>{const x=Object.assign({to},t);MAIL.outbox.unshift(Object.assign({at:Date.now(),status:'Demo: nicht versendet'},x));return x};
  if(m.t==='signup'){const r=SU.register(state.signups,m);emit();return{t:'signedUp',sid:r.sid,eid:r.eid,code:r.code,name:r.entry.name,demoMail:r.entry.email?mail(r.entry.email,MAIL.templates.signedUp(r.entry.name,r.tournament,r.code)):null}}
  if(m.t==='signupCancel'){const r=SU.cancel(state.signups,m);emit();return{t:'cancelled',sid:m.sid,eid:r.entry.id,demoMail:r.entry.email?mail(r.entry.email,MAIL.templates.cancelled(r.entry.name,r.tournament)):null}}
  if(m.t==='admin'){pin();const a=m.a;
    if(a==='signupDetails')return{t:'signups',list:SU.adminView(state.signups)};
    if(a==='outbox')return{t:'outbox',list:MAIL.outbox,configured:false};
    if(a==='backups')return{t:'backups',list:[]};
    if(String(a).startsWith('verein'))throw new Error('Die Vereinsstatistik gibt es nur auf dem Vereinsserver.');
    if(a==='restore')throw new Error('In der Demo gibt es keine Sicherungen auf dem Server.');
    if(a==='kasse'||/^kasse[A-Z]/.test(String(a))){const r=KA.action(state,m,pin().role==='admin');if(a!=='kasse')emit();return r}
    if(a==='streams'){state.streams=ST.set(m.links);emit();return{t:'ok'}}
    if(String(a).startsWith('liga')){LG.admin(state,m);LG.sync(state);emit();return{t:'ok'}}
    if(String(a).startsWith('signup')){SU.adminAction(state.signups,m);emit();return{t:'signups',list:SU.adminView(state.signups)}}
    if(a==='create'){if(state.current&&state.current.stage!=='done'&&!m.force)throw new Error('Es läuft noch ein Turnier.');const t=E.create(Object.assign({},m.cfg||{},{extraBusy:LG.busyTables(state)}));if(state.current)state.archive.unshift(state.current);state.current=t;KA.attach(state,t)}
    else if(a==='end'){if(state.current){state.archive.unshift(state.current);state.current=null}}
    else{if(!state.current)throw new Error('Kein Turnier aktiv.');E.adminAction(state.current,m)}
    LG.sync(state);state.archive=state.archive.slice(0,20);emit();return{t:'ok'}}
  if(m.t==='liga'){const pins=ligaPins(),p=String(m.pin||''),w=String(m.who||'admin');
    const sp=state.demoStaff.find(s=>s.on&&s.own&&s.liga&&s.pin===p);
    const who=w==='admin'?(p===PIN?{role:'admin'}:sp?{role:'sport',name:sp.name,job:sp.role}:null):(pins[w]&&pins[w]===p?{role:'team',team:w,must:!state.demoOwn[w]}:null);
    if(!who)throw new Error(w==='admin'?'Falsche PIN. In der Demo: Admin-PIN 1234.':'Falsche PIN. In der Demo: Spielführer 1001 bis 1005 (der Reihe nach).');
    const a=m.a,ok=x=>who.role==='admin'||who.role==='sport'||LG.allowed(state,who.team,x);
    if(a==='ligaAuth')return{t:'ligaAuth',role:who.role,team:who.team||null,must:!!who.must,name:who.name||'',job:who.job||''};
    if(who.must)throw new Error(MUST);
    if(a==='ligaPins'||a==='ligaPinNew'){if(who.role!=='admin')throw new Error('Nur mit der Admin-PIN.');
      if(a==='ligaPinNew'){const t=String(m.team||'');state.demoPins[t]=String(300000+Math.floor(Math.random()*600000));state.demoOwn[t]=false;emit()}
      const P=ligaPins(),out={};Object.keys(P).forEach(k=>{out[k]=state.demoOwn[k]?null:P[k]});return{t:'ligaPins',pins:out,own:state.demoOwn}}
    if(a==='backups')return{t:'backups',list:[]};
    if(a==='restore')throw new Error('In der Demo gibt es keine Sicherungen auf dem Server.');
    if(!/^liga[A-Z]/.test(String(a)))throw new Error('Unbekannte Aktion.');
    if(a==='ligaPass'){demoPass(true);emit();return{t:'ok'}}
    if(!ok(m))throw new Error('Das gehört nicht zu deiner Mannschaft.');
    LG.admin(state,m);demoPass();LG.sync(state);emit();return{t:'ok'}}
  if(m.t==='table'){if(!LG.table(state,m)){if(!state.current)throw new Error('Kein Turnier aktiv.');E.tableAction(state.current,m)}LG.sync(state);emit();return{t:'ok'}}
  throw new Error('Unbekannte Nachricht.');
}
window.PBC_DEMO={connect(cb){listener=cb;setTimeout(()=>cb({t:'state',state:pub()}),0);
  return{readyState:1,send(raw){const m=JSON.parse(raw);setTimeout(()=>{let r;try{r=handle(m)}catch(e){r={t:'err',msg:e.message}}cb(Object.assign({ref:m.ref},r))},0)}}},
  reset(){localStorage.removeItem(KEY);location.reload()}};
// Archiv-Abruf (/api/turnier/ID) beantworten
const of=window.fetch.bind(window);
window.fetch=(u,o)=>{const x=String(u).match(/api\/turnier\/([\w-]+)/);if(x){const t=state.archive.find(a=>a.id===x[1]);return Promise.resolve({ok:!!t,json:()=>Promise.resolve(t)})}return of(u,o)};
})();
