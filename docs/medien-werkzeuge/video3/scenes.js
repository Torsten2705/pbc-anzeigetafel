// ---------- Anleitung: Bausteine ----------
const O=.8;                                   // Sprechbeginn je Szene (Intro: 3.0)
const cue=(k,i)=>(k==='intro'?3:O)+CUES[k][i][0];
const TB={x:360,y:150,w:1200};                // großes Tablet: Innenfläche 1200 breit, Faktor .95
const SP=(ix,iy)=>[TB.x+TB.w*.025+ix*.95,TB.y+TB.w*.025+iy*.95];
function hand(x,y,press=0){const s=1-.12*press;
  return `<div style="left:${x-34}px;top:${y-10}px;width:150px;height:190px;transform:scale(${s}) rotate(-18deg);transform-origin:34px 10px;filter:drop-shadow(0 14px 18px rgba(0,0,0,.5))"><svg viewBox="0 0 150 190" width="150" height="190" style="left:0;top:0">
   <path d="M22 10 C22 0 46 0 46 10 V78 C52 70 70 70 74 80 C80 72 98 74 100 86 C108 80 124 84 124 98 V140 C124 170 104 186 76 186 H62 C40 186 28 172 20 154 L4 112 C0 100 14 92 24 102 L22 104 Z" fill="#fff" stroke="#0b1f3a" stroke-width="5" stroke-linejoin="round"/>
   <path d="M46 78 V112 M74 80 V112 M100 86 V114" stroke="#0b1f3a" stroke-width="4" stroke-linecap="round"/></svg></div>`}
function ripple(x,y,p){if(p<=0||p>=1)return '';const r=20+110*eo(p);
  return `<div style="left:${x-r}px;top:${y-r}px;width:${2*r}px;height:${2*r}px;border-radius:50%;border:${8*(1-p)+2}px solid #ffb020;opacity:${1-p}"></div><div style="left:${x-r*.55}px;top:${y-r*.55}px;width:${1.1*r}px;height:${1.1*r}px;border-radius:50%;background:#fff;opacity:${.35*(1-p)}"></div>`}
// Finger: keys = [[zeit, x, y, tippen?], …] in Bühnenkoordinaten
function finger(t,keys,show=[0,99]){if(t<show[0]-.7||t>show[1]+.7||!keys.length)return '';
  let x=2000,y=1250,prev=[2000,1250];
  for(const k of keys){const p=eio(seg(t,k[0]-.75,k[0]-.08));x=lerp(prev[0],k[1],p);y=lerp(prev[1],k[2],p);if(t<k[0]-.08)break;prev=[k[1],k[2]]}
  const out=seg(t,show[1],show[1]+.7);x=lerp(x,2000,ei(out));y=lerp(y,1250,ei(out));
  let press=0,rip='';for(const k of keys)if(k[3]){press=Math.max(press,1-Math.abs(t-k[0])/.15);rip+=ripple(k[1],k[2],seg(t,k[0],k[0]+.7))}
  return rip+hand(x,y,cl(press))}
function glow(x,y,w,h,t,a,b,r=18){if(t<a||t>b)return '';const p=seg(t,a,a+.4)*(1-seg(t,b-.3,b)),pu=.5+.5*Math.sin(t*7);
  return `<div style="left:${x-10}px;top:${y-10}px;width:${w+20}px;height:${h+20}px;border-radius:${r}px;border:6px solid #ffb020;opacity:${p};box-shadow:0 0 ${20+20*pu}px rgba(255,176,32,.8),inset 0 0 ${10+10*pu}px rgba(255,176,32,.5)"></div>`}
function glowI(ix,iy,iw,ih,t,a,b,r){const [x,y]=SP(ix,iy);return glow(x,y,iw*.95,ih*.95,t,a,b,r)}
function step(n,title,t){const p=seg(t,.1,.6);
  return ball(n,120,110,90,(1-eo(p))*-360,p,`transform:translateX(${(1-eo(p))*-300}px)`)+txt(title,195,52,78,{op:p,tf:`translateX(${(1-eo(p))*-120}px)`,st:'text-shadow:0 4px 20px rgba(0,0,0,.6)'})}
function chapter(title,t){const p=seg(t,.1,.6);
  return `<div style="left:50px;top:40px;width:${title.length*38+90}px;height:100px;border-radius:999px;background:#ffb020;opacity:${p};transform:scale(${lerp(.5,1,back(p))});transform-origin:0 50%"></div>`+txt(title,95,52,72,{c:'#071629',op:p})}
function card(x,y,w,h,inner,p,o={}){return `<div style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:28px;background:${o.bg||'rgba(255,255,255,.08)'};border:3px solid ${o.bd||'rgba(255,255,255,.2)'};box-shadow:0 30px 60px rgba(0,0,0,.4);opacity:${p};transform:translateY(${(1-eo(p))*80}px) scale(${lerp(.9,1,eo(p))})">${inner}</div>`}
const check=(x,y,s,c='#2ecc71')=>`<div style="left:${x-s/2}px;top:${y-s/2}px;width:${s}px;height:${s}px;border-radius:50%;background:${c};box-shadow:0 0 ${s/2}px ${c}"><svg viewBox="0 0 100 100" style="left:0;top:0;width:100%;height:100%"><path d="M27 52 L44 68 L74 34" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`;
function tmIcon(x,y,s){return `<div style="left:${x}px;top:${y}px;width:${s}px;height:${s}px;border-radius:${s*.22}px;background:#156eba;box-shadow:0 8px 20px rgba(0,0,0,.4)"></div>${txt('TM',x+s/2,y+s*.12,s*.5,{al:'center',tf:'translateX(-50%)'})}<div style="left:${x+s*.22}px;top:${y+s*.64}px;width:${s*.56}px;height:${s*.035}px;background:#ffb020;border-radius:4px"></div>${txt('SCORER',x+s/2,y+s*.71,s*.13,{al:'center',tf:'translateX(-50%)',ls:.12})}`}
const btn=(x,y,w,h,label,o={})=>`<div style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:${o.r??16}px;background:${o.bg||'#156eba'};transform:scale(${1-.06*(o.press||0)});box-shadow:${o.sh||'none'}"></div>`+txt(label,x+w/2,y+h/2-(o.s||34)/2,o.s||34,{al:'center',tf:'translateX(-50%)',c:o.c||'#fff',f:o.f,wt:o.wt,up:o.up})+(o.sub?txt(o.sub,x+w/2,y+h/2+(o.s||34)/2+6,20,{al:'center',tf:'translateX(-50%)',c:o.c||'#fff',f:'Barlow',wt:600,up:false,op:.8}):'');
// ---------- Bildschirme der App (Innenfläche 1200 × 726) ----------
function home(t){let h=`<div style="left:0;top:0;width:1200px;height:726px;background:linear-gradient(160deg,#5b8fd1,#1f3f75)"></div>`+txt('19:30',60,40,120,{wt:500,f:"'Barlow',sans-serif"})+txt('Freitag, 12. Dezember',64,170,30,{f:"'Barlow',sans-serif",wt:600,up:false});
  const apps=[['Kamera','#3a3f47'],['Chrome','#e8eaed'],['Fotos','#f4b400'],['Uhr','#2b2f36'],['Einstellungen','#6b7280']];
  apps.forEach((a,i)=>{const x=170+i*190,y=520;h+=`<div style="left:${x}px;top:${y}px;width:110px;height:110px;border-radius:26px;background:${a[1]};opacity:.85"></div>`+txt(a[0],x+55,y+122,20,{al:'center',tf:'translateX(-50%)',f:"'Barlow',sans-serif",wt:600,up:false})});
  h+=tmIcon(830,300,150)+txt('TM Scorer',905,462,26,{al:'center',tf:'translateX(-50%)',f:"'Barlow',sans-serif",wt:700,up:false});
  return h}
const NAMES=['Anna Albrecht','Ben Becker','Carla Conrad','David Dietz','Eva Engel'];
function setup(o){let h=bar('PBC Gelnhausen e.V.','Tisch 3 · Neues Spiel')+txt('Spiel',30,116,24,{f:"'Barlow',sans-serif",wt:700,ls:.12,op:.7});
  ['8-Ball','9-Ball','10-Ball','14.1','One Pocket','Bank Pool'].forEach((g,i)=>{const x=30+(i%3)*190,y=150+Math.floor(i/3)*150,on=o.game===i;
    h+=`<div style="left:${x}px;top:${y}px;width:175px;height:135px;border-radius:16px;background:rgba(255,255,255,${on?.2:.07});border:${on?4:2}px solid ${on?'#fff':'rgba(255,255,255,.15)'}"></div>`+ball([8,9,1,1,6,3][i],54,x+87,y+48)+txt(g,x+87,y+88,28,{al:'center',tf:'translateX(-50%)'})});
  h+=txt('Anstoß-Regel',30,470,24,{f:"'Barlow',sans-serif",wt:700,ls:.12,op:.7})+`<div style="left:30px;top:505px;width:555px;height:80px;border-radius:16px;background:rgba(255,255,255,.07)"></div><div style="left:300px;top:511px;width:280px;height:68px;border-radius:12px;background:#fff"></div>`+txt('Winnerbreak',165,528,30,{al:'center',tf:'translateX(-50%)'})+txt('Wechselbreak',440,528,30,{al:'center',tf:'translateX(-50%)',c:'#071629'});
  const fld=(lbl,y,v,ty,act)=>{const mem=!!v,shown=v||ty||'';return txt(lbl,640,y,24,{f:"'Barlow',sans-serif",wt:700,ls:.12,op:.7})+`<div style="left:640px;top:${y+30}px;width:520px;height:80px;border-radius:14px;background:rgba(0,0,0,.3);border:${act||mem?3:2}px solid ${mem?'#2ecc71':act?'#6fb2ff':'rgba(255,255,255,.25)'}"></div>`+
    txt(shown||lbl+' – Namen eintippen',665,y+52,36,{f:"'Barlow',sans-serif",wt:600,up:false,op:shown?1:.45})+(act&&!mem?`<div style="left:${668+shown.length*19}px;top:${y+50}px;width:3px;height:42px;background:#fff"></div>`:'')+(mem?txt('✓',1120,y+50,40,{c:'#2ecc71',f:"Arial"}):'')};
  h+=fld('Heim',120,o.heim,o.tyH,o.act==='heim')+fld('Gast',250,o.gast,o.tyG,o.act==='gast');
  h+=txt('Race to',640,390,24,{f:"'Barlow',sans-serif",wt:700,ls:.12,op:.7})+btn(640,420,90,90,'−',{bg:'rgba(255,255,255,.12)',s:50})+txt(o.race,900,428,76,{al:'center',tf:'translateX(-50%)'})+btn(1070,420,90,90,'+',{bg:'rgba(255,255,255,.12)',s:50});
  [3,5,7,9,11,13].forEach((n,i)=>{const on=o.race===n;h+=`<div style="left:${640+i*88}px;top:530px;width:76px;height:60px;border-radius:30px;background:${on?'#ffb020':'rgba(255,255,255,.1)'}"></div>`+txt(n,678+i*88,542,34,{al:'center',tf:'translateX(-50%)',c:on?'#071629':'#fff'})});
  h+=btn(640,615,520,92,'Spiel starten',{bg:'#fff',c:'#071629',s:46,press:o.press||0});
  if(o.list){const top=o.list==='heim'?240:370,p=o.listP??1,L=o.items,q=o.q.length;h+=`<div style="left:640px;top:${top}px;width:520px;height:${L.length*72}px;border-radius:14px;background:#fff;box-shadow:0 20px 50px rgba(0,0,0,.5);opacity:${p};transform:translateY(${(1-eo(p))*-20}px)"></div>`;
    L.forEach((n,i)=>{const on=o.pick===i,k=n.toLowerCase().split(' ').reduce((a,w,j,ws)=>a>=0?a:w.startsWith(o.q.toLowerCase())?ws.slice(0,j).join(' ').length+(j?1:0):-1,-1),x0=670;
      const html=n.slice(0,k)+'<b style="position:static;color:#156eba;font-weight:800">'+n.slice(k,k+q)+'</b>'+n.slice(k+q);
      h+=(on?`<div style="left:640px;top:${top+i*72}px;width:520px;height:72px;background:#dbe9f8;opacity:${p}"></div>`:'')+txt(html,x0,top+i*72+19,34,{c:'#0b1f3a',f:"'Barlow',sans-serif",wt:500,up:false,op:p,st:'white-space:nowrap'})})}
  return h}
function tboard(sc,o={}){let h=bar('PBC Gelnhausen e.V.','Tisch 3 · 9-Ball · Race to 5')+`<div style="left:1090px;top:16px;width:64px;height:64px;border-radius:14px;background:rgba(255,255,255,.18)"></div>`+txt('↶',1122,14,52,{al:'center',tf:'translateX(-50%)',f:"Arial",wt:700});
  [0,1].forEach(k=>{const x=40+k*640,n=['Anna','Ben'][k],pop=(o.pop||[0,0])[k];
    h+=`<div style="left:${x}px;top:120px;width:480px;height:590px;border-radius:24px;background:rgba(255,255,255,${k?.05:.09});${k?'':'box-shadow:inset 0 0 0 4px #ffb020'}"></div>`+txt(k?'Gast':'Heim',x+240,145,22,{al:'center',tf:'translateX(-50%)',f:"'Barlow',sans-serif",wt:700,ls:.15,op:.7})+txt(n,x+240,180,64,{al:'center',tf:'translateX(-50%)'})+
      txt(sc[k],x+240,270,280,{al:'center',tf:`translateX(-50%) scale(${1+.25*pop})`,c:pop>0.05?'#ffb020':'#fff'})+
      `<div style="left:${x+40}px;top:${600}px;width:400px;height:84px;border-radius:16px;background:#156eba;transform:scale(${1-.06*((o.press||[0,0])[k])})"></div>`+txt('+ Rack gewonnen',x+240,620,38,{al:'center',tf:'translateX(-50%)'})});
  h+=ball(9,110,600,320)+txt(sc[0]+' : '+sc[1],600,420,46,{al:'center',tf:'translateX(-50%)'});
  return h}
function tcall(o){return bar('Herbstturnier','Turnier · Tisch 3')+txt('Neues Spiel · Halbfinale',600,125,30,{al:'center',tf:'translateX(-50%)',c:'#ffb020',f:"'Barlow',sans-serif",wt:700,up:false})+
  txt('Max Muster',330,190,70,{al:'center',tf:'translateX(-50%)'})+txt('vs',600,205,40,{al:'center',tf:'translateX(-50%)',op:.6})+txt('Lena Beispiel',870,190,70,{al:'center',tf:'translateX(-50%)'})+
  txt('9-Ball · Race to 4 · Wechselbreak',600,290,30,{al:'center',tf:'translateX(-50%)',f:"'Barlow',sans-serif",wt:600,up:false,op:.8})+
  txt('Ausstoßen: Wer hat gewonnen und stößt an?',600,370,36,{al:'center',tf:'translateX(-50%)',f:"'Barlow',sans-serif",wt:700,up:false})+
  btn(60,440,520,180,'Max Muster',{bg:'rgba(255,255,255,.1)',s:56,sub:'stößt an',press:o.press?.[0]||0})+btn(620,440,520,180,'Lena Beispiel',{bg:'rgba(255,255,255,.1)',s:56,sub:'stößt an',press:o.press?.[1]||0})}
function tmatch(sc,o={}){let h=bar('Herbstturnier','Turnier · Tisch 3');
  [0,1].forEach(k=>{const x=40+k*640,pop=(o.pop||[0,0])[k];h+=`<div style="left:${x}px;top:120px;width:480px;height:590px;border-radius:24px;background:rgba(255,255,255,.07)"></div>`+txt(['Max Muster','Lena Beispiel'][k],x+240,150,52,{al:'center',tf:'translateX(-50%)'})+txt(sc[k],x+240,240,260,{al:'center',tf:`translateX(-50%) scale(${1+.25*pop})`,c:pop>.05?'#ffb020':'#fff'})+
    btn(x+30,590,110,90,'−',{bg:'rgba(255,255,255,.12)',s:50})+btn(x+160,590,290,90,'+ Rack',{s:42,press:(o.press||[0,0])[k]})});
  h+=txt('Race to',600,300,26,{al:'center',tf:'translateX(-50%)',f:"'Barlow',sans-serif",wt:600,up:false,op:.7})+txt('4',600,340,70,{al:'center',tf:'translateX(-50%)'});
  if(o.confirm!=null){const p=o.confirm;h+=`<div style="left:0;top:96px;width:1200px;height:630px;background:rgba(5,13,26,.88);opacity:${p}"></div>`+
    `<div style="left:0;top:0;opacity:${p}">`+txt('Max Muster gewinnt',600,150,80,{al:'center',tf:'translateX(-50%)',c:'#ffb020'})+txt('Max Muster 4 : 2 Lena Beispiel',600,250,36,{al:'center',tf:'translateX(-50%)',f:"'Barlow',sans-serif",wt:600,up:false})+
    txt('Beide Spieler bestätigen das Ergebnis mit ihrem Namen.',600,320,30,{al:'center',tf:'translateX(-50%)',f:"'Barlow',sans-serif",wt:600,up:false,op:.85})+
    [0,1].map(k=>{const d=o.ok[k];return btn(60+k*560,400,520,170,(d?'✓ ':'')+['Max Muster','Lena Beispiel'][k],{bg:d?'#2e9d5b':'rgba(255,255,255,.12)',s:50,sub:d?'hat bestätigt':'bestätigt das Ergebnis',press:o.press?.[k]||0})}).join('')+`</div>`}
  return h}
function phone(x,y,w,inner,o={}){const h=w*2;return `<div style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;transform:${o.tf||'none'};opacity:${o.op??1}"><div style="inset:0;background:#111;border-radius:${w*.13}px;box-shadow:0 40px 80px rgba(0,0,0,.6)"></div><div style="left:${w*.045}px;top:${w*.045}px;width:${w*.91}px;height:${h-w*.09}px;border-radius:${w*.1}px;overflow:hidden;background:#f2f6fb"><div style="left:0;top:0;width:400px;height:${(h-w*.09)/(w*.91)*400}px;transform:scale(${w*.91/400});transform-origin:0 0">${inner}</div></div></div>`}
const pbar=(s)=>`<div style="left:0;top:0;width:400px;height:110px;background:#156eba"></div>${crest(50,62,56)}${txt('PBC Gelnhausen e.V.',92,40,28)}${txt(s,92,74,18,{f:"'Barlow',sans-serif",wt:600,up:false,op:.85})}`;
// ---------- Szenen ----------
const S={};
S.intro=t=>{let h=bg(t,'#0d3566');
  for(let i=1;i<=9;i++){const x=((t*220+i*260)%2400)-240,y=880+Math.sin(i)*40;h+=ball(i,70,x,y,t*200+i*40,.5)}
  const p=seg(t,.4,1.2);h+=ring(960,380,seg(t,.8,2),1000)+ring(960,380,seg(t,.95,2.2),800,'#156eba')+crest(960,380,lerp(20,320,back(p)),p)+burst(960,380,seg(t,.8,2.6),60,650);
  const q=seg(t,1.4,1.9);h+=txt('TM Scorer',960,580,150,{al:'center',tf:`translateX(-50%) scale(${lerp(1.8,1,eo(q))})`,op:q,st:'text-shadow:0 0 60px rgba(255,176,32,.5)'})+sweep(560,580,800,160,seg(t,2,3.2));
  const s=seg(t,2.2,2.8);h+=txt('So geht’s · Schritt für Schritt',960,750,56,{al:'center',tf:`translateX(-50%) translateY(${(1-eo(s))*30}px)`,c:'#ffb020',op:s,f:"'Barlow',sans-serif",wt:700,up:false});
  return {h,shake:t>.8&&t<1.2?(1-seg(t,.8,1.2))*14:0}};
S.oeffnen=t=>{let h=bg(t)+step(1,'App öffnen',t);
  const z=seg(t,6.0,7.0);const [ix,iy]=[905,375];
  let inner=home(t);
  if(z>0)inner+=`<div style="left:0;top:0;width:1200px;height:726px;transform-origin:${ix}px ${iy}px;transform:scale(${lerp(.1,1,eio(z))});opacity:${eo(z)};border-radius:${(1-z)*120}px;overflow:hidden;background:radial-gradient(ellipse at 30% 0%,#123a6a,#071629 70%)">${setup({race:7})}</div>`;
  h+=tablet(TB.x,TB.y,TB.w,inner,{glare:seg(t,7.2,8.4)});
  const [fx,fy]=SP(905,375);h+=glowI(830,300,150,150,t,cue('oeffnen',1)+.3,5.5,34)+finger(t,[[5.6,fx,fy,1]],[3.8,6.2]);
  return {h}};
S.waehlen=t=>{let h=bg(t)+step(2,'Spiel und Namen',t);
  const typed=(w,a,b)=>w.slice(0,Math.round(w.length*seg(t,a,b)));
  const o={game:t>4.2?1:null,race:7,heim:t>15.2?'Anna Albrecht':'',gast:t>19.8?'Ben Becker':''};
  if(t>8.0&&t<=15.2){o.act='heim';o.tyH=typed('An',9.4,10.6)}
  if(t>17.4&&t<=19.8){o.act='gast';o.tyG=typed('Be',17.9,18.5)}
  if(t>11.0&&t<15.45){o.list='heim';o.q='An';o.items=['Andreas Weber','Anna Albrecht','Mia Anders'];o.listP=seg(t,11.0,11.4)*(1-seg(t,15.25,15.45));o.pick=t>15.0?1:null}
  if(t>18.7&&t<20.05){o.list='gast';o.q='Be';o.items=['Ben Becker','Tom Berger'];o.listP=seg(t,18.7,19.0)*(1-seg(t,19.85,20.05));o.pick=t>19.6?0:null}
  h+=tablet(TB.x,TB.y,TB.w,setup(o));
  h+=glowI(220,150,175,135,t,cue('waehlen',1),4.4)+glowI(640,150,520,80,t,cue('waehlen',2),8.1)+glowI(640,312,520,72,t,cue('waehlen',3)+.3,15.1,0);
  // Tastatur-Hinweis: Buchstaben fliegen ins Feld
  for(const [ch,at] of [['A',9.4],['n',10.0]]){const p=seg(t,at-.5,at);if(p>0&&p<1){const [x,y]=SP(680+(ch==='n'?20:0),190);h+=txt(ch,lerp(x+40,x,eo(p)),lerp(y+260,y,eo(p))-20,90,{c:'#ffb020',up:false,op:1-p*.6})}}
  for(const [ch,at] of [['B',17.9],['e',18.5]]){const p=seg(t,at-.5,at);if(p>0&&p<1){const [x,y]=SP(680+(ch==='e'?20:0),320);h+=txt(ch,lerp(x+40,x,eo(p)),lerp(y+260,y,eo(p))-20,90,{c:'#ffb020',up:false,op:1-p*.6})}}
  h+=finger(t,[[4.2,...SP(307,217),1],[8.0,...SP(900,190),1],[9.4,...SP(1180,560),0],[15.2,...SP(900,276),1],[17.4,...SP(900,320),1],[18.6,...SP(1180,640),0],[19.8,...SP(900,406),1]],[2.6,20.6]);
  return {h}};
S.race=t=>{let h=bg(t)+step(3,'Bis wie viel?',t);
  const race=t>4.5?5:7,go=seg(t,13.0,13.25)*(1-seg(t,13.25,13.6));
  h+=tablet(TB.x,TB.y,TB.w,setup({game:1,heim:'Anna Albrecht',gast:'Ben Becker',race,press:go}));
  h+=glowI(640,420,520,170,t,cue('race',1),6)+finger(t,[[4.5,...SP(768,560),1],[13.1,...SP(900,661),1]],[2.8,14]);
  // Erklärung Race to 5
  const e=seg(t,6.2,6.8)*(1-seg(t,11.4,11.9));
  if(e>0){let c=txt('Race to 5',310,40,90,{al:'center',tf:'translateX(-50%)',c:'#ffb020'})+txt('Wer zuerst 5 Spiele gewinnt',310,145,38,{al:'center',tf:'translateX(-50%)',f:"'Barlow',sans-serif",wt:700,up:false});
    for(let i=0;i<5;i++){const q=seg(t,7.3+i*.45,7.6+i*.45);c+=ball(i+1,80,70+i*120,270,(1-q)*-200,.25+.75*q,`transform:scale(${lerp(.6,1,back(q))})`)}
    c+=txt('hat gewonnen!',310,340,44,{al:'center',tf:'translateX(-50%)',op:seg(t,9.8,10.2),c:'#2ecc71'});
    h+=`<div style="left:0;top:0;opacity:${e}">`+card(1230,440,620,420,c,e,{bg:'rgba(7,22,41,.94)',bd:'#ffb020'})+`</div>`}
  if(t>13.1)h+=burst(...SP(900,661),seg(t,13.1,14.6),40,500);
  return {h}};
S.zaehlen=t=>{let h=bg(t)+step(4,'Zählen',t);
  const taps=[[5.0,0,1],[6.2,1,1],[8.3,0,1],[10.6,1,1],[15.6,1,-1]];let sc=[0,0],pop=[0,0],press=[0,0];
  for(const [a,k,d] of taps){if(t>=a)sc[k]+=d;const p=seg(t,a,a+.5);if(p>0&&p<1&&d>0)pop[k]=1-p;if(d>0)press[k]=Math.max(press[k],1-Math.abs(t-a)/.15)}
  press=press.map(x=>cl(x));
  const shake=t>10.6&&t<11.2?Math.sin(t*60)*8*(1-seg(t,10.6,11.2)):0;
  h+=`<div style="left:${shake}px;top:0;width:1920px;height:1080px">`+tablet(TB.x,TB.y,TB.w,tboard(sc,{pop,press}))+`</div>`;
  h+=glowI(80,600,400,84,t,cue('zaehlen',1)+1.2,5.2)+glowI(40,260,480,300,t,cue('zaehlen',2),9.4)+glowI(1090,16,64,64,t,cue('zaehlen',5),15.7,14);
  if(t>10.6&&t<13.5){const p=seg(t,10.6,10.9)*(1-seg(t,13.2,13.5));h+=`<div style="left:1330px;top:200px;border-radius:20px;width:330px;height:100px;background:#d42a20;opacity:${p};transform:rotate(-6deg) scale(${lerp(.5,1,back(p))})"></div>`+txt('Vertippt!',1495,218,64,{al:'center',tf:'translateX(-50%) rotate(-6deg)',op:p})}
  h+=finger(t,[[5.0,...SP(280,642),1],[6.2,...SP(920,642),1],[8.3,...SP(280,642),1],[10.6,...SP(920,642),1],[15.6,...SP(1122,48),1]],[3.2,16.6]);
  if(t>15.6)h+=check(...SP(1122,150),110*back(seg(t,15.7,16.1)));
  return {h}};
S.sieg=t=>{let h=bg(t,'#13305e')+step(5,'Gewonnen!',t);
  const w=seg(t,.6,1.2);
  let inner=tboard([5,3])+`<div style="left:0;top:96px;width:1200px;height:630px;background:rgba(5,13,26,.9);opacity:${w}"></div><div style="left:0;top:0;opacity:${w}">`+txt('Anna gewinnt',600,170,110,{al:'center',tf:`translateX(-50%) scale(${lerp(1.5,1,back(w))})`,c:'#ffb020'})+txt('9-Ball · 5 : 3',600,310,48,{al:'center',tf:'translateX(-50%)',f:"'Barlow',sans-serif",wt:700,up:false})+
    (t>4.9?`<div style="left:440px;top:390px;width:320px;height:60px;border-radius:30px;background:#2e9d5b;opacity:${seg(t,4.9,5.3)}"></div>`+txt('✓ Gespeichert',600,402,34,{al:'center',tf:'translateX(-50%)',op:seg(t,4.9,5.3)}):'')+
    btn(390,500,420,100,'Neues Spiel',{bg:'#fff',c:'#071629',s:48,press:cl(1-Math.abs(t-9.6)/.15)})+`</div>`;
  h+=tablet(TB.x,TB.y,TB.w,inner);
  for(let i=0;i<70&&t>.8;i++){const p=seg(t,.8+R(i)*1.2,5.5+R(i)*1.5);h+=`<div style="left:${R(i+1)*1920}px;top:${-40+p*1200}px;width:16px;height:26px;background:${['#ffb020','#fff','#d42a20','#156eba','#0f7a3d'][i%5]};transform:rotate(${p*900*R(i+2)}deg);opacity:${p<1&&p>0?1:0}"></div>`}
  h+=burst(960,330,seg(t,.8,2.6),60,700)+glowI(390,500,420,100,t,cue('sieg',2),9.5)+finger(t,[[9.6,...SP(600,550),1]],[8.4,10.4]);
  return {h}};
S.turnier=t=>{let h=bg(t,'#0e2346')+chapter('Im Turnier',t);
  // Turnierleitung ruft auf: Lichtstrahl, dann dreht sich das Tablet
  const b=seg(t,4.6,6.0);
  if(b>0&&b<1){for(let k=0;k<14;k++){const q=cl(eio(b)-k*.02),x=lerp(120,960,q),y=lerp(330,520,q)-Math.sin(q*3.14)*260;h+=`<div style="left:${x-22+k}px;top:${y-22+k}px;width:${44-k*2.6}px;height:${44-k*2.6}px;border-radius:50%;background:${k?'#ffb020':'#fff'};opacity:${1-k/14};box-shadow:0 0 40px #ffb020"></div>`}}
  const lp=seg(t,3.6,4.2)*(1-seg(t,6.5,7));h+=card(40,250,300,170,txt('Turnierleitung',150,30,34,{al:'center',tf:'translateX(-50%)',c:'#0b1f3a'})+btn(30,85,240,60,'Aufrufen',{bg:'#ffb020',c:'#071629',s:30,press:cl(1-Math.abs(t-4.5)/.15)}),lp,{bg:'#fff',bd:'#fff'});
  const fp=seg(t,6.0,7.0),ang=180*eio(fp);
  const ph=t<12.4?0:t<16.9?1:2;
  const okT=[18.6,20.1],ok=[t>okT[0],t>okT[1]];
  const sc=[t>14.9?1:0,t>15.7?1:0];if(t>16.3){sc[0]=4;sc[1]=2}
  const pop=[seg(t,14.9,15.4)>0&&seg(t,14.9,15.4)<1?1-seg(t,14.9,15.4):0,seg(t,15.7,16.2)>0&&seg(t,15.7,16.2)<1?1-seg(t,15.7,16.2):0];
  const backS=ph===0?tcall({press:[cl(1-Math.abs(t-12.0)/.15),0]}):tmatch(sc,{pop,press:[cl(1-Math.abs(t-14.9)/.15),cl(1-Math.abs(t-15.7)/.15)],confirm:ph===2?seg(t,16.9,17.4):null,ok,press2:0});
  h+=`<div style="left:0;top:0;width:1920px;height:1080px;perspective:2200px"><div style="left:${TB.x}px;top:${TB.y}px;width:${TB.w}px;height:${TB.w*.625}px;transform-style:preserve-3d;transform:rotateY(${ang}deg)">
    <div style="inset:0;backface-visibility:hidden">${tablet(0,0,TB.w,tboard([2,1]))}</div><div style="inset:0;backface-visibility:hidden;transform:rotateY(180deg)">${tablet(0,0,TB.w,backS,{glare:seg(t,7,8.2)})}</div></div></div>`;
  if(fp>0)h+=ring(960,520,seg(t,6.6,7.8),800);
  h+=glowI(60,440,520,180,t,cue('turnier',2)+.4,12.1)+glowI(620,440,520,180,t,cue('turnier',2)+.4,12.1);
  if(ph===2)h+=glowI(60,400,520,170,t,17.2,18.7)+glowI(620,400,520,170,t,18.7,20.2);
  h+=finger(t,[[12.0,...SP(320,530),1],[14.9,...SP(345,635),1],[15.7,...SP(985,635),1],[18.6,...SP(320,485),1],[20.1,...SP(880,485),1]],[10.2,20.8]);
  if(t>16.0&&t<16.9){const p=seg(t,16.0,16.2)*(1-seg(t,16.7,16.9));h+=txt('… und so weiter …',960,960,1,{op:0})+`<div style="left:760px;top:60px;width:400px;height:80px;border-radius:40px;background:rgba(255,255,255,.15);opacity:${p}"></div>`+txt('Spiel läuft …',960,76,46,{al:'center',tf:'translateX(-50%)',op:p})}
  if(t>cue('turnier',5)){const p=seg(t,cue('turnier',5),cue('turnier',5)+.5);h+=burst(960,500,seg(t,cue('turnier',5),cue('turnier',5)+1.8),70,800)+check(1700,300,180*back(p))+txt('Fertig!',1700,420,80,{al:'center',tf:'translateX(-50%)',op:p,c:'#2ecc71'})}
  return {h}};
S.liga=t=>{let h=bg(t,'#13284a')+chapter('Ligaspieltag',t);
  const inner=bar('Ligaspieltag','PBC Gelnhausen 1 – BSV Musterstadt · Tisch 2')+txt('Partie 3',600,140,34,{al:'center',tf:'translateX(-50%)',c:'#ffb020',f:"'Barlow',sans-serif",wt:700,up:false})+
    txt('Tom Test',330,210,76,{al:'center',tf:'translateX(-50%)'})+txt('vs',600,225,40,{al:'center',tf:'translateX(-50%)',op:.6})+txt('Kai Klein',870,210,76,{al:'center',tf:'translateX(-50%)'})+
    txt('Heim',330,300,26,{al:'center',tf:'translateX(-50%)',f:"'Barlow',sans-serif",wt:700,op:.7})+txt('Gast',870,300,26,{al:'center',tf:'translateX(-50%)',f:"'Barlow',sans-serif",wt:700,op:.7})+
    txt('8-Ball · Race to 5',600,380,36,{al:'center',tf:'translateX(-50%)',f:"'Barlow',sans-serif",wt:600,up:false})+btn(60,460,520,170,'Tom Test',{bg:'rgba(255,255,255,.1)',s:56,sub:'Heim · stößt an'})+btn(620,460,520,170,'Kai Klein',{bg:'rgba(255,255,255,.1)',s:56,sub:'Gast · stößt an'});
  const sp=seg(t,4.3,5.0),fl=seg(t,5.6,6.6);
  h+=card(lerp(60,700,eio(fl)),lerp(330,420,eio(fl)),360,200,txt('Spielführer',180,30,36,{al:'center',tf:'translateX(-50%)',c:'#0b1f3a'})+txt('Tisch 2 ✓',180,95,56,{al:'center',tf:'translateX(-50%)',c:'#156eba'}),sp*(1-fl),{bg:'#fff',bd:'#fff'});
  const tp=seg(t,6.2,7.0);h+=tablet(TB.x,TB.y,TB.w,inner,{op:.35+.65*tp,glare:seg(t,6.6,7.8)});
  if(tp>0)h+=ring(960,520,seg(t,6.4,7.6),800);
  return {h}};
S.anmelden=t=>{let h=bg(t,'#122c55')+chapter('Anmelden',t);
  const form=t>12.7,ok=t>20.0;
  const typed=(s,a,b)=>s.slice(0,Math.round(s.length*seg(t,a,b)));
  let inner=pbar(form?'Anmeldung':'Turnier-Anmeldung');
  if(!form)inner+=`<div style="left:20px;top:140px;width:360px;height:250px;border-radius:20px;background:#fff;box-shadow:0 4px 14px rgba(0,0,0,.1)"></div>`+txt('Herbstturnier 9-Ball',40,165,34,{c:'#0b1f3a'})+txt('Sa 13.12. · 19 Uhr · 16 Plätze',40,215,22,{c:'#50627a',f:"'Barlow',sans-serif",wt:600,up:false})+btn(40,280,320,80,'Anmelden',{s:36,press:cl(1-Math.abs(t-12.2)/.15)});
  else{const fp=seg(t,12.7,13.2);inner+=`<div style="left:${(1-eo(fp))*400}px;top:0;width:400px;height:800px">`+txt('Herbstturnier 9-Ball',20,135,32,{c:'#0b1f3a'})+
    txt('Vor- und Nachname',20,195,22,{c:'#50627a',f:"'Barlow',sans-serif",wt:700,up:false})+`<div style="left:20px;top:225px;width:360px;height:66px;border-radius:12px;background:#fff;border:2px solid #b9c7d8"></div>`+txt(typed('Anna Albrecht',15.0,16.6),36,243,30,{c:'#0b1f3a',f:"'Barlow',sans-serif",wt:600,up:false})+
    txt('Telefon / Handy',20,315,22,{c:'#50627a',f:"'Barlow',sans-serif",wt:700,up:false})+`<div style="left:20px;top:345px;width:360px;height:66px;border-radius:12px;background:#fff;border:2px solid #b9c7d8"></div>`+txt(typed('0151 2345678',17.0,18.6),36,363,30,{c:'#0b1f3a',f:"'Barlow',sans-serif",wt:600,up:false})+
    btn(20,450,360,90,'Verbindlich anmelden',{bg:ok?'#2e9d5b':'#156eba',s:32,press:cl(1-Math.abs(t-20.0)/.15)})+
    (ok?txt('✓ Du bist angemeldet!',200,570,34,{al:'center',tf:'translateX(-50%)',c:'#2e9d5b',op:seg(t,20.1,20.5)})+txt('Dein Abmelde-Code: K7M4QX',200,625,24,{al:'center',tf:'translateX(-50%)',c:'#50627a',f:"'Barlow',sans-serif",wt:700,up:false,op:seg(t,20.6,21)}):'')+`</div>`}
  const px=520,py=110,pw=440;
  h+=phone(px,py,pw,inner);
  const PS=(ix,iy)=>[px+pw*.045+ix*pw*.91/400,py+pw*.045+iy*pw*.91/400];
  const u=seg(t,4.4,5.0);h+=card(1080,260,760,300,txt('Im Internet:',380,40,40,{al:'center',tf:'translateX(-50%)',f:"'Barlow',sans-serif",wt:700,up:false,op:.8})+txt(typed('pbc.thor27.de/anmeldung',5.0,8.0)||' ',380,115,76,{al:'center',tf:'translateX(-50%)',c:'#ffb020',up:false}),u,{bg:'rgba(7,22,41,.9)',bd:'#ffb020'});
  h+=glowI(0,0,0,0,t,0,0);
  h+=glow(...PS(40,280),320*pw*.91/400,80*pw*.91/400,t,cue('anmelden',2)-.3,12.3)+glow(...PS(20,450),360*pw*.91/400,90*pw*.91/400,t,18.8,20.1);
  h+=finger(t,[[12.2,...PS(200,320),1],[14.8,...PS(200,258),1],[16.9,...PS(200,378),1],[20.0,...PS(200,495),1]],[10.6,20.8]);
  if(ok)h+=burst(...PS(200,495),seg(t,20.0,21.6),50,600,['#2ecc71','#fff','#ffb020']);
  return {h}};
S.live=t=>{let h=bg(t,'#18204a')+chapter('Spielstände live',t);
  const ti=seg(t,.2,1.0);
  h+=`<div style="left:${lerp(1900,860,eo(ti))}px;top:200px;width:980px;height:560px"><div style="inset:0;background:#0c0e12;border-radius:16px;box-shadow:0 40px 90px rgba(0,0,0,.7)"></div><div style="left:14px;top:14px;width:952px;height:532px;background:#071629;overflow:hidden"><div style="left:0;top:0;width:952px;height:64px;background:#156eba"></div>${txt('Live im Vereinsheim',24,14,40)}
    ${[0,1,2,3].map(i=>{const x=24+(i%2)*464,y=90+Math.floor(i/2)*220,s=[[3,2],[1,4],[4,4],[0,2]][i];return `<div style="left:${x}px;top:${y}px;width:440px;height:200px;border-radius:14px;background:rgba(255,255,255,.07)"></div>${txt('Tisch '+(i+1),x+20,y+14,28,{c:'#ffb020'})}${txt(['Max','Tom','Eva','Mia'][i],x+20,y+60,40)}${txt(['Lena','Uwe','Kai','Ben'][i],x+20,y+130,40)}${txt(s[0],x+380,y+56,56)}${txt(s[1],x+380,y+126,56)}`}).join('')}</div></div>`;
  const ph=seg(t,.6,1.4),ad=seg(t,2.6,3.2);h+=`<div style="left:760px;top:830px;width:880px;height:96px;border-radius:48px;background:rgba(7,22,41,.9);border:3px solid #ffb020;opacity:${ad}"></div>`+txt('pbc.thor27.de',1200,842,70,{al:'center',tf:'translateX(-50%)',c:'#ffb020',up:false,op:ad});
  h+=phone(lerp(-500,360,eo(ph)),180,380,pbar('Ergebnisse')+[0,1,2,3,4].map(i=>`<div style="left:20px;top:${130+i*96}px;width:360px;height:84px;border-radius:14px;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.08);opacity:${seg(t,1.4+i*.25,1.8+i*.25)}"></div>${txt(['Max 4 : 2 Lena','Tom 3 : 4 Uwe','Eva 4 : 0 Kai','Mia 4 : 3 Ben','Anna 2 : 4 Jan'][i],40,155+i*96,32,{c:'#0b1f3a',f:"'Barlow',sans-serif",wt:700,up:false,op:seg(t,1.4+i*.25,1.8+i*.25)})}`).join(''),{tf:'rotate(-4deg)'});
  h+=`<div style="left:1580px;top:220px;width:150px;height:56px;border-radius:12px;background:#d42a20;opacity:${(.6+.4*Math.sin(t*7))*ti}"></div>`+txt('● Live',1655,230,36,{al:'center',tf:'translateX(-50%)',op:ti});
  return {h}};
S.hilfe=t=>{let h=bg(t,'#0f2648')+chapter('Wenn etwas nicht klappt',t);
  const c1=seg(t,3.6,4.2),c2=seg(t,12.6,13.2),c3=seg(t,17.6,18.2);
  const pu=.5+.5*Math.sin(t*8);
  let a=`<div style="left:190px;top:50px;width:120px;height:120px;border-radius:50%;background:#e74c3c;box-shadow:0 0 ${30+40*pu}px #e74c3c"></div>`+txt('Punkt rot?',250,210,64,{al:'center',tf:'translateX(-50%)'})+txt('Kein Internet.',250,290,40,{al:'center',tf:'translateX(-50%)',f:"'Barlow',sans-serif",wt:700,up:false,op:.85});
  if(t>8.2)a+=check(250,430,120*back(seg(t,8.2,8.6)))+txt('Weiterzählen!',250,510,46,{al:'center',tf:'translateX(-50%)',c:'#2ecc71',op:seg(t,8.4,8.8)});
  const sw=seg(t,14.0,14.8),re=seg(t,15.6,16.4);
  let b=(re>0?'':`<div style="left:130px;top:${lerp(60,-120,eio(sw))}px;width:240px;height:150px;border-radius:16px;background:#156eba;border:4px solid #fff;opacity:${1-sw}"></div>`)+(re>0?tmIcon(195,60,110):'')+
    (sw>0&&sw<1?txt('↑',250,230,90,{al:'center',tf:'translateX(-50%)',c:'#ffb020'}):'')+txt('Sieht komisch aus?',250,290,46,{al:'center',tf:'translateX(-50%)'})+txt('Schließen und',250,370,38,{al:'center',tf:'translateX(-50%)',f:"'Barlow',sans-serif",wt:700,up:false,op:.85})+txt('neu öffnen.',250,420,38,{al:'center',tf:'translateX(-50%)',f:"'Barlow',sans-serif",wt:700,up:false,op:.85});
  let c=`<svg style="left:170px;top:40px" width="160" height="170" viewBox="0 0 160 170"><circle cx="80" cy="50" r="40" fill="#ffb020"/><path d="M10 165 C10 110 150 110 150 165 Z" fill="#ffb020"/></svg>`+
    `<div style="left:290px;top:30px;width:190px;height:90px;border-radius:20px;background:#fff;opacity:${seg(t,18.4,18.8)}"></div>`+txt('Ich helfe!',385,52,40,{al:'center',tf:'translateX(-50%)',c:'#0b1f3a',op:seg(t,18.4,18.8)})+
    txt('Turnierleitung',250,290,52,{al:'center',tf:'translateX(-50%)'})+txt('fragen.',250,360,40,{al:'center',tf:'translateX(-50%)',f:"'Barlow',sans-serif",wt:700,up:false,op:.85});
  h+=card(120,220,500,620,a,c1)+card(710,220,500,620,b,c2)+card(1300,220,500,620,c,c3);
  return {h}};
S.updates=t=>{let h=bg(t,'#10305a')+chapter('Updates',t);
  const A=t<7.4;
  if(A){const p=seg(t,.3,1.0);
    h+=`<svg style="left:760px;top:${lerp(-200,150,eo(p))}px" width="400" height="220" viewBox="0 0 400 220"><path d="M100 180 C40 180 30 110 85 100 C90 40 170 30 195 75 C220 30 310 40 305 105 C360 110 360 180 300 180 Z" fill="#fff"/></svg>`+txt('Neues vom Verein',960,lerp(-60,290,eo(p)),40,{al:'center',tf:'translateX(-50%)',c:'#0b1f3a',f:"'Barlow',sans-serif",wt:700,up:false});
    for(let i=0;i<16;i++){const q=(t*1.1+R(i))%1;h+=`<div style="left:${880+R(i+5)*160}px;top:${380+q*300}px;width:14px;height:14px;border-radius:50%;background:#ffb020;opacity:${seg(t,1,1.6)*(1-q)};box-shadow:0 0 14px #ffb020"></div>`}
    h+=tablet(610,620,700,tboard([0,0]),{glare:seg(t,2,3.2)});
    const k=seg(t,5.0,5.5);h+=`<div style="left:1380px;top:700px;width:460px;height:110px;border-radius:55px;background:#2e9d5b;opacity:${k};transform:scale(${lerp(.5,1,back(k))})"></div>`+txt('Kommt von selbst',1610,722,56,{al:'center',tf:'translateX(-50%)',op:k})+(t>5.2?check(1380,765,120*back(seg(t,5.2,5.6))):'');
  }else{
    const bn=seg(t,11.6,12.2),dlg=t>16.9,ins=seg(t,19.0,20.4),done=t>20.4;
    let inner=tboard([2,1]);
    if(!dlg)inner+=`<div style="left:180px;top:${lerp(760,600,eo(bn))}px;width:840px;height:96px;border-radius:48px;background:#0b1f3a;border:3px solid #ffb020;box-shadow:0 6px 24px rgba(0,0,0,.45)"></div>`+txt('Neue App-Version verfügbar',230,lerp(790,630,eo(bn)),34,{f:"'Barlow',sans-serif",wt:700,up:false})+btn(690,lerp(772,612,eo(bn)),230,72,'Jetzt holen',{bg:'#ffb020',c:'#071629',s:32,r:36,press:cl(1-Math.abs(t-16.4)/.15),f:"'Barlow',sans-serif",up:false})+txt('✕',965,lerp(788,628,eo(bn)),36,{f:"Arial",op:.8});
    else{inner+=`<div style="left:0;top:0;width:1200px;height:726px;background:rgba(0,0,0,.55)"></div><div style="left:250px;top:150px;width:700px;height:${done?380:400}px;border-radius:28px;background:#f4f6fa"></div>`+tmIcon(290,190,110)+txt('TM Scorer',420,205,48,{c:'#0b1f3a'})+txt('Version 5.0',420,262,28,{c:'#50627a',f:"'Barlow',sans-serif",wt:600,up:false});
      if(!ins&&!done)inner+=txt('Möchtest du ein Update für',290,330,32,{c:'#0b1f3a',f:"'Barlow',sans-serif",wt:600,up:false})+txt('diese App installieren?',290,372,32,{c:'#0b1f3a',f:"'Barlow',sans-serif",wt:600,up:false})+txt('Abbrechen',520,465,32,{c:'#156eba',f:"'Barlow',sans-serif",wt:700,up:false})+btn(700,445,210,74,'Installieren',{bg:'#156eba',s:30,r:37,f:"'Barlow',sans-serif",up:false,press:cl(1-Math.abs(t-18.9)/.15)});
      else if(!done)inner+=txt('Wird installiert …',290,350,34,{c:'#0b1f3a',f:"'Barlow',sans-serif",wt:700,up:false})+`<div style="left:290px;top:420px;width:620px;height:22px;border-radius:11px;background:#dde3ec"></div><div style="left:290px;top:420px;width:${620*eio(ins)}px;height:22px;border-radius:11px;background:#156eba"></div>`;
      else inner+=txt('Fertig! Alles ist noch da.',290,350,40,{c:'#2e9d5b',f:"'Barlow',sans-serif",wt:700,up:false})+txt('Tisch, Namen und Spielstand bleiben.',290,410,28,{c:'#50627a',f:"'Barlow',sans-serif",wt:600,up:false})}
    const tp=seg(t,7.4,8.1);h+=tablet(TB.x,TB.y+lerp(200,0,eo(tp)),TB.w,inner,{op:tp});
    if(!dlg)h+=glowI(180,600,840,96,t,12.3,16.5,48);else if(!done)h+=glowI(700,445,210,74,t,17.4,18.95,37);
    h+=finger(t,[[16.4,...SP(805,648),1],[18.9,...SP(805,482),1]],[15.0,19.6]);
    if(done){h+=burst(960,500,seg(t,20.4,22),60,700,['#2ecc71','#fff','#ffb020'])+check(1620,330,160*back(seg(t,20.5,20.9)))}
  }
  return {h}};
S.outro=t=>{let h=`<div style="inset:0;background:radial-gradient(ellipse at 50% 45%,#0f3d72,#02060d 70%)"></div>`;
  for(let i=1;i<=9;i++){const p=eo(seg(t,.2+i*.08,1.4+i*.08)),a=i/9*6.283+t*.4,r=lerp(1400,290,p);h+=ball(i,84,960+Math.cos(a)*r,400+Math.sin(a)*r*.8,a*57)}
  const c=seg(t,1.0,1.8);h+=crest(960,400,lerp(0,300,back(c)),c)+ring(960,400,seg(t,1.2,2.4),1000);
  const s=seg(t,cue('outro',1),cue('outro',1)+.5);h+=txt('Viel Spaß beim Spielen!',960,720,110,{al:'center',tf:`translateX(-50%) scale(${lerp(1.4,1,eo(s))})`,op:s,c:'#ffb020',st:'text-shadow:0 0 60px rgba(255,176,32,.5)'})+burst(960,770,seg(t,3.4,5),60,800);
  h+=txt('TM Scorer · pbc.thor27.de',960,870,46,{al:'center',tf:'translateX(-50%)',op:seg(t,4.6,5.2),f:"'Barlow',sans-serif",wt:700,up:false,c:'#cfe2f7'});
  h+=`<div style="inset:0;background:#000;opacity:${seg(t,9,10)}"></div>`;
  return {h}};
