const {chromium}=require('playwright');const U='http://localhost:3999',IMG=__dirname+'/img/';
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:1500,height:900},deviceScaleFactor:2})).newPage();
 await p.goto(U+'/');await p.waitForTimeout(1000);
 for(const [t,f] of [['Gruppen','pub-gruppen'],['K.-o.-Runde','pub-ko'],['Ergebnisse','pub-ergebnisse']]){await p.click(`button:has-text("${t}")`);await p.waitForTimeout(500);await p.screenshot({path:IMG+f+'.png',fullPage:true})}
 const m=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true})).newPage();await m.goto(U+'/');await m.waitForTimeout(1000);await m.click('button:has-text("K.-o.-Runde")');await m.waitForTimeout(400);await m.screenshot({path:IMG+'handy-ko.png'});
 await b.close()})();
