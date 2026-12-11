'use strict';
// Baut die Demo für GitHub Pages (Ordner ../../demo): dieselben Seiten wie auf dem Server,
// aber der "Server" läuft im Browser. Daten bleiben auf dem Gerät, Tabs im selben Browser
// sind über BroadcastChannel verbunden. Aufruf: node tools/build-demo.js
const fs = require('node:fs');
const path = require('node:path');

const SRV = path.join(__dirname, '..');
const OUT = path.join(SRV, '..', 'demo');
fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(path.join(SRV, 'public'), OUT, { recursive: true, filter: src => !['tafel', 'apps', 'apps.html', 'offline', '.well-known'].some(x => src.includes(path.join('public', x))) });

const engine = fs.readFileSync(path.join(SRV, 'src', 'engine.js'), 'utf8');
const signups = fs.readFileSync(path.join(SRV, 'src', 'signups.js'), 'utf8');
const mailer = fs.readFileSync(path.join(SRV, 'src', 'mailer.js'), 'utf8');
const streams = fs.readFileSync(path.join(SRV, 'src', 'streams.js'), 'utf8');
const liga = fs.readFileSync(path.join(SRV, 'src', 'liga.js'), 'utf8');
const kasse = fs.readFileSync(path.join(SRV, 'src', 'kasse.js'), 'utf8');
const ligaData = fs.readFileSync(path.join(SRV, 'src', 'liga-data.json'), 'utf8');

const VER = require('node:crypto').createHash('sha1').update(fs.readFileSync(path.join(SRV, 'public', 'assets', 'client.js'))).update(fs.readFileSync(path.join(SRV, 'public', 'assets', 'app.css'))).update(engine + liga + ligaData + signups + kasse).digest('hex').slice(0, 8);
const mock = `'use strict';
// Demo-Server im Browser (automatisch erzeugt von server/tools/build-demo.js)
(function(){
const rndHex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,'0')).join('');
const fakeCrypto={randomBytes:n=>({toString:()=>rndHex(n)}),createHash:()=>({update:s=>({digest:()=>'h'+String(s)})}),randomInt:(a,b)=>a+Math.floor(Math.random()*(b-a))};
const mods={};
const load=(src)=>{const module={exports:{}};new Function('module','exports','require','process',src)(module,module.exports,n=>mods[n]||fakeCrypto,{env:{}});return module.exports};
const E=mods['./engine']=load(${JSON.stringify(engine)});
mods['./liga-data.json']=${ligaData.trim()};
const LG=load(${JSON.stringify(liga)});
const SU=load(${JSON.stringify(signups)});
const KA=load(${JSON.stringify(kasse)});
const MAIL=load(${JSON.stringify(mailer)});
const ST=load(${JSON.stringify(streams)});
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
window.fetch=(u,o)=>{const x=String(u).match(/api\\/turnier\\/([\\w-]+)/);if(x){const t=state.archive.find(a=>a.id===x[1]);return Promise.resolve({ok:!!t,json:()=>Promise.resolve(t)})}return of(u,o)};
})();
`;
fs.writeFileSync(path.join(OUT, 'assets', 'demo.js'), mock);
// Turnierlogik für das Tablet (rechnet ohne WLAN weiter), wie /assets/engine.js auf dem Server
fs.writeFileSync(path.join(OUT, 'assets', 'engine.js'), '(function(){var module={exports:{}},exports=module.exports;\n' + engine + '\nwindow.PBC_ENGINE=module.exports;})();\n');

const banner = `<div style="position:fixed;left:8px;bottom:8px;z-index:99;background:#ffb020;color:#111;font:700 12px/1.3 Barlow,system-ui,sans-serif;padding:6px 10px;border-radius:8px;box-shadow:0 2px 8px rgba(0,0,0,.4)">DEMO · Daten nur auf diesem Gerät · <a href="index.html" style="color:#111">Start</a> · <a href="#" onclick="PBC_DEMO.reset();return false" style="color:#111">zurücksetzen</a></div>`;
for (const f of fs.readdirSync(OUT).filter(f => f.endsWith('.html'))) {
  let h = fs.readFileSync(path.join(OUT, f), 'utf8');
  h = h.replace(/(href|src)="\/assets\//g, '$1="assets/')
    .replace(/href="\/tafel\/"/g, 'href="../"')
    .replace(/href="\/anmeldung"/g, 'href="anmeldung.html"')
    .replace(/href="\/live"/g, 'href="live.html"')
    .replace(/href="\/impressum(#\w+)?"/g, 'href="impressum.html$1"')
    .replace(/\{\{(\w+)\}\}/g, (m, k) => k === 'VEREIN' ? 'PBC Gelnhausen e.V.' : k === 'HOSTER' ? 'Hetzner Online GmbH' : k === 'REGISTER_BLOCK' ? '' : '<span class="missing">in der Demo nicht eingetragen</span>')
    .replace(/href="\/"/g, 'href="index.html"')
    .replace(/'\/assets\//g, "'assets/")
    .replace(/url\(\/assets\//g, 'url(assets/')
    .replace(/src="\/assets\/logo.png"/g, 'src="assets/logo.png"')
    .replace(/\/assets\/logo\.png/g, 'assets/logo.png')
    .replace('<script src="assets/client.js"></script>', '<script src="assets/demo.js"></script>\n<script src="assets/client.js"></script>')
    // Versionsnummer an Skripte/CSS hängen, damit Browser nach einem Update nicht die alten Dateien nehmen
    .replace(/(assets\/(?:client|demo|engine)\.js|assets\/app\.css)"/g, `$1?v=${VER}"`);
  if (f !== 'overlay.html' && f !== 'spielbericht.html' && f !== 'bogen141.html') h = h.replace('</body>', banner + '\n</body>');
  fs.writeFileSync(path.join(OUT, f), h);
}
// Startseite der Demo verlinkt alle Bereiche
let idx = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8');
idx = idx.replace('<main class="page" id="main">', `<nav class="page" style="padding-bottom:0"><div class="box" style="display:grid;gap:10px"><div class="h2" style="font-size:22px">Demo zum Ausprobieren</div><p class="meta" style="margin:0">Alle Bereiche laufen hier ohne Server. Öffne Turnierleitung und Tisch in zwei Tabs, dann siehst du, wie ein Spiel am Tisch ankommt.</p><div class="tabs"><a class="btn light small" href="leitung.html">Turnierleitung (PIN 1234)</a><a class="btn ghost small" href="tv.html">Fernseher (TV)</a><a class="btn ghost small" href="tisch.html?nr=1">Tisch 1</a><a class="btn ghost small" href="tisch.html?nr=2">Tisch 2</a><a class="btn ghost small" href="anmeldung.html">Anmeldung</a><a class="btn ghost small" href="overlay.html?tisch=1">OBS-Overlay</a><a class="btn ghost small" href="monitor.html">Monitor</a><a class="btn ghost small" href="live.html">Livestreams</a><a class="btn ghost small" href="../">Anzeigetafel</a><a class="btn ghost small" href="liga.html?m=2">Ligaspieltage 2. Mannschaft (PIN 1002)</a><a class="btn ghost small" href="liga.html?m=admin">Ligaspieltage Admin (PIN 1234)</a></div></div></nav>\n<main class="page" id="main">`);
fs.writeFileSync(path.join(OUT, 'index.html'), idx);
console.log('Demo gebaut in', OUT);
