const {chromium}=require('playwright');const IMG=__dirname+'/img/';
(async()=>{const b=await chromium.launch();
 const l=await (await b.newContext({viewport:{width:1500,height:900},deviceScaleFactor:2})).newPage();
 await l.goto('http://localhost:3999/leitung');await l.waitForTimeout(700);
 await l.click('[data-pinfor="turnier"]');await l.waitForTimeout(400);await l.click('[data-pick="admin"]');for(const d of '4711')await l.click(`[data-key="${d}"]`);await l.click('[data-key="ok"]');await l.waitForTimeout(800);
 await l.click('[data-view="anmeldung"]');await l.waitForTimeout(900);await l.evaluate(()=>{const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode())n.nodeValue=n.nodeValue.replace('http://localhost:3999','https://pbc.thor27.de');document.querySelectorAll('input').forEach(i=>{if(i.value.includes('localhost'))i.value=i.value.replace('http://localhost:3999','https://pbc.thor27.de')})});await l.screenshot({path:IMG+'leit-anmeldungen.png'});
 console.log(await l.$eval('code, .url, input[readonly]',e=>e.textContent||e.value).catch(()=>'?'));
 await b.close()})();
