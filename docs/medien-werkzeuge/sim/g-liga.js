const {chromium}=require('playwright');const U='file:///home/user/pbc-anzeigetafel/demo/',IMG=__dirname+'/img/';
const hide=p=>p.evaluate(()=>{for(const e of document.querySelectorAll('body *'))if(/^DEMO/.test(e.textContent)&&getComputedStyle(e).position==='fixed')e.style.display='none'});
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1400,height:900},deviceScaleFactor:2});const p=await ctx.newPage();
 const errs=[];ctx.on('page',x=>x.on('pageerror',e=>errs.push(e.message)));p.on('pageerror',e=>errs.push(e.message));
 await p.goto(U+'liga.html?m=admin');await p.waitForTimeout(700);await hide(p);await p.screenshot({path:IMG+'liga-login.png'});
 await p.fill('#pin','1234');await p.click('[data-act="login"]');await p.waitForTimeout(600);await hide(p);
 await p.screenshot({path:IMG+'liga-plan.png'});
 await p.click('[data-act="ligaStart"]');await p.waitForTimeout(600);
 // Aufstellung: erst Heim (verdeckt speichern), dann Gast; lineup() klickt danach „aufdecken“
 const pickSide=async(round,s,off)=>{for(let i=0;i<4;i++){await p.click(`[data-pick$="|${i}|${s}"]`);await p.waitForTimeout(120);
   const n=await p.$$('.pkl .nm:not([disabled])');await n[(i+off+round*2)%n.length].click();await p.waitForTimeout(80)}};
 const pick=async(round)=>{await pickSide(round,'home',0);await p.click('[data-act="ligaLineupHome"]');await p.waitForTimeout(600);await pickSide(round,'away',1)};
 await pick(0);await p.mouse.move(5,5);await hide(p);await p.screenshot({path:IMG+'liga-aufgestellt.png'});
 await p.click('[data-act="ligaLineup"]');await p.waitForTimeout(700);await hide(p);await p.screenshot({path:IMG+'liga-tag1.png'});
 const fid=await p.evaluate(()=>Object.keys(PBC.state.liga.days).find(k=>PBC.state.liga.days[k].stage!=='done'));
 const ms=()=>p.evaluate(f=>Object.values(PBC.state.liga.days[f].matches),fid);
 const t=await ctx.newPage();await t.setViewportSize({width:1280,height:800});await t.goto(U+'tisch.html?nr=1');await t.waitForTimeout(6500);await hide(t);await t.screenshot({path:IMG+'liga-tisch141-start.png'});
 const m141=(await ms()).find(m=>m.table===1&&m.status==='called');console.log('14.1',m141&&m141.p,m141&&m141.disc);
 const T=a=>t.evaluate(a=>PBC.send(Object.assign({t:'table'},a)),Object.assign({table:1,id:m141.id},a));
 await T({a:'lag',k:0});await t.waitForTimeout(300);
 const series=[3,0,7,2,11,0,5,14,1,9,4,0,16,6,2,8,0,12,3,23,5,1,10,7,4,13,2,18,0,9,6,15,3,11,8,20,2,14,5,9];let si=0;
 const cur=async()=>(await ms()).find(x=>x.id===m141.id);
 for(let guard=0;guard<200;guard++){let m=await cur();if(m.status!=='live')break;let k=series[si++%series.length];
   if(si===6){await T({a:'foul',n:m.st.table});continue}
   let c=m.st.table;while(k>0){const sc=(await cur()).st;const take=Math.min(k,c-1,100-sc.score[sc.active]);if(take<=0)break;c=c-take;k-=take;await T({a:'pot',n:c});const mm=await cur();if(mm.status!=='live'){k=0;break}c=mm.st.table}
   m=await cur();if(m.status!=='live')break;await T({a:'miss',n:m.st.table});
   if(si===14){await t.waitForTimeout(400);await hide(t);await t.screenshot({path:IMG+'liga-tisch141.png'})}}
 await t.waitForTimeout(500);await hide(t);await t.screenshot({path:IMG+'liga-tisch141-ende.png'});
 await T({a:'confirm',k:0});await T({a:'confirm',k:1});await t.waitForTimeout(300);
 const R=(id,s0,s1)=>p.evaluate(x=>PBC.send(Object.assign({t:'liga',who:'admin',pin:'1234',a:'ligaResult'},x)),{fid,id,s0:String(s0),s1:String(s1)});
 for(const m of (await ms()).filter(m=>m.round===1&&m.status!=='done'))await R(m.id,...[[6,4],[5,7],[6,2]][m.idx%3]);
 await p.waitForTimeout(800);await hide(p);await p.screenshot({path:IMG+'liga-durchgang2.png'});
 await pick(1);await p.click('[data-act="ligaLineup"]');await p.waitForTimeout(700);
 for(const m of (await ms()).filter(m=>m.round===2&&m.status!=='done'))await R(m.id,...(m.disc==='14.1'?[100,64]:[[6,3],[4,7],[7,5]][m.idx%3]));
 await p.waitForTimeout(800);await hide(p);await p.screenshot({path:IMG+'liga-fertig.png',fullPage:true});
 console.log((await ms()).map(m=>m.round+':'+m.disc+' '+m.p.join('-')+' '+m.score+' '+m.status).join('\n'));
 const btns=await p.$$eval('button',x=>x.map(y=>y.dataset.act+'|'+y.textContent.trim()).filter(s=>/bericht|bogen/i.test(s)));console.log(btns);
 const [sb]=await Promise.all([ctx.waitForEvent('page',{timeout:5000}),p.click('button:has-text("Spielbericht")',{timeout:5000})]).catch(e=>[null]);
 if(sb){await sb.setViewportSize({width:1000,height:1300});await sb.waitForTimeout(1200);await sb.screenshot({path:IMG+'liga-spielbericht.png',fullPage:true})}else console.log('kein Spielbericht-Knopf');
 const [bg]=await Promise.all([ctx.waitForEvent('page',{timeout:5000}),p.click('[data-act="bogen141"] >> nth=0',{timeout:5000})]).catch(e=>[null]);
 if(bg){await bg.setViewportSize({width:1000,height:1300});await bg.waitForTimeout(1200);await bg.screenshot({path:IMG+'liga-bogen141.png',fullPage:true})}else console.log('kein Bogen');
 console.log('Fehler',errs);await b.close()})();
