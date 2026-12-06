const W=require('./ws');const {chromium}=require('playwright');const U='http://localhost:3999',IMG=__dirname+'/img/';
(async()=>{const o=await W();const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:1280,height:800},deviceScaleFactor:2})).newPage();
 await p.goto(U+'/tisch?nr=1');await p.waitForTimeout(6000);
 const m=o.ms().find(x=>x.table===1&&x.status==='called');const R=(k)=>o.T({a:'rack',table:1,id:m.id,k,d:1});
 // Anstoß über die Oberfläche versuchen
 await o.T({a:'lag',table:1,id:m.id,k:0});await p.waitForTimeout(700);await p.screenshot({path:IMG+'tisch-start.png'});
 await R(0);await R(1);await R(0);await p.waitForTimeout(500);
 await p.screenshot({path:IMG+'tisch-live.png'});
 await R(0);await R(1);await R(0);await p.waitForTimeout(700);await p.screenshot({path:IMG+'tisch-bestaetigen.png'});
 await o.T({a:'confirm',table:1,id:m.id,k:0});await p.waitForTimeout(500);await p.screenshot({path:IMG+'tisch-bestaetigen2.png'});
 await o.T({a:'confirm',table:1,id:m.id,k:1});await p.waitForTimeout(900);await p.screenshot({path:IMG+'tisch-naechstes2.png'});
 // andere Tische anspielen
 for(const x of []){await o.T({a:'lag',table:x.table,id:x.id,k:x.table%2});for(let i=0;i<x.table%4+1;i++)await o.T({a:'rack',table:x.table,id:x.id,k:i%2,d:1})}
 await o.wait(400);console.log(o.ms().map(x=>x.status).join(' '));
 await b.close();o.close();process.exit(0)})();
