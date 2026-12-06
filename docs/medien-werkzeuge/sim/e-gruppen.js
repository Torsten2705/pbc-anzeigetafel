const W=require('./ws');const {chromium}=require('playwright');const U='http://localhost:3999',IMG=__dirname+'/img/';
const N=+process.argv[2]||12,TAG=process.argv[3]||'mitte';
// Stärke je Spieler für plausible Ergebnisse
const S={};'Anna Albrecht,Bernd Becker,Carla Conrad,David Dietz,Eva Engel,Frank Fuchs,Gina Gross,Hans Hahn,Ina Imhof,Jan Jung,Kai Klein,Lisa Lang,Mia Maurer,Nils Neumann,Olga Ott'.split(',').forEach((n,i)=>S[n]=[7,3,9,5,8,2,6,4,7,5,6,8,3,4,9][i]);
(async()=>{const o=await W();let k=0;
 // erst laufende Tische (Partie am Tisch) per Tablet fertig spielen, sonst Leitung trägt ein
 for(let i=0;i<N;i++){const t=o.st.current;const m=Object.values(t.matches).filter(m=>['called','live','ready'].includes(m.status)&&m.p[0]&&m.p[1]&&!m.bye).sort((a,b)=>(b.status==='live')-(a.status==='live')||a.prio-b.prio)[0];if(!m)break;
  k++;const a=S[m.p[0]]+((k*7)%5),b=S[m.p[1]]+((k*3)%5);const race=m.stage==='G'?4:5;const w=a>=b?0:1;const l=Math.min(race-1,Math.abs(a-b)>4?(k%2):1+(k%3));
  await o.A({a:'result',id:m.id,s0:String(w?l:race),s1:String(w?race:l)});await o.wait(60)}
 // laufende Tische anspielen
 for(const x of o.ms().filter(x=>x.status==='called')){await o.T({a:'lag',table:x.table,id:x.id,k:0});for(let i=0;i<(x.table*5)%4+1;i++)await o.T({a:'rack',table:x.table,id:x.id,k:(i+x.table)%2,d:1});
   await o.T({a:'clock',table:x.table,id:x.id,clk:{run:true,left:[27,18,24,8,12,30][x.table-1],full:30}})}
 await o.wait(500);console.log('stage',o.st.current.stage,o.ms().filter(m=>m.status==='done').length,'fertig');
 const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1500,height:900},deviceScaleFactor:2});
 const l=await ctx.newPage();await l.goto(U+'/leitung');await l.waitForTimeout(700);
 await l.click('[data-pinfor="turnier"]');await l.waitForTimeout(400);await l.click('[data-pick="admin"]');for(const d of '4711')await l.click(`[data-key="${d}"]`);await l.click('[data-key="ok"]');await l.waitForTimeout(900);
 await l.screenshot({path:IMG+`leitstand-${TAG}.png`});await l.screenshot({path:IMG+`leitstand-${TAG}-voll.png`,fullPage:true});
 const tv=await (await b.newContext({viewport:{width:1920,height:1080}})).newPage();await tv.goto(U+'/tv');await tv.waitForTimeout(1500);await tv.screenshot({path:IMG+`tv-${TAG}.png`});
 const mo=await (await b.newContext({viewport:{width:1920,height:1080}})).newPage();await mo.goto(U+'/monitor?ansicht=uebersicht&wechsel=0');await mo.waitForTimeout(1500);await mo.screenshot({path:IMG+`monitor-${TAG}.png`});
 await mo.goto(U+'/monitor?tisch=3&wechsel=0');await mo.waitForTimeout(1500);await mo.screenshot({path:IMG+`monitor-t3-${TAG}.png`});
 const pu=await (await b.newContext({viewport:{width:1500,height:900},deviceScaleFactor:2})).newPage();await pu.goto(U+'/');await pu.waitForTimeout(1200);await pu.screenshot({path:IMG+`ergebnisse-${TAG}.png`,fullPage:true});
 await b.close();o.close();process.exit(0)})();
