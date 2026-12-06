const W=require('./ws');const {chromium}=require('playwright');const U='http://localhost:3999',IMG=__dirname+'/img/';
const names='Anna Albrecht,Bernd Becker,Carla Conrad,David Dietz,Eva Engel,Frank Fuchs,Gina Gross,Hans Hahn,Ina Imhof,Jan Jung,Kai Klein,Lisa Lang,Mia Maurer,Nils Neumann'.split(',');
const clubs=['PBC Gelnhausen','PBC Gelnhausen','BC Musterstadt','PBC Gelnhausen','BSV Beispielheim','PBC Gelnhausen','BC Musterstadt'];
(async()=>{const o=await W();
 const r=await o.A({a:'signupCreate',cfg:{name:'Nikolaus-Cup 9-Ball',date:'2026-12-13',time:'11:00',deadline:'2026-12-12',disc:'9',mode:'groups',max:24,fee:'10 €',info:'Gruppen mit je 5 Spielern, die besten 8 spielen K.-o. Race to 4, ab Viertelfinale Race to 5.'}});
 await o.wait(200);const sid=o.st.signups[0].id;
 for(let i=0;i<names.length;i++)await o.send({t:'signup',sid,name:names[i],club:clubs[i%7],phone:'0151 '+(1000000+i*7919),consent:true});
 const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:1500,height:900},deviceScaleFactor:2})).newPage();
 await p.goto(U+'/anmeldung');await p.waitForTimeout(900);await p.screenshot({path:IMG+'anmeldung.png'});
 // eigene Anmeldung im Formular
 const f=await p.$('input[name="name"],#name');console.log('form?',!!f);
 await b.close();o.close();process.exit(0)})();
