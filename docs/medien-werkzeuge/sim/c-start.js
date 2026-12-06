const {chromium}=require('playwright');const U='http://localhost:3999',IMG=__dirname+'/img/';
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1500,height:900},deviceScaleFactor:2});const l=await ctx.newPage();
 await l.goto(U+'/leitung');await l.waitForTimeout(700);
 await l.click('[data-pinfor="turnier"]');await l.waitForTimeout(400);await l.click('[data-pick="admin"]');for(const d of '4711')await l.click(`[data-key="${d}"]`);await l.click('[data-key="ok"]');await l.waitForTimeout(800);
 await l.click('[data-view="anmeldung"]');await l.waitForTimeout(900);await l.click('[data-act="suTake"]');await l.waitForTimeout(500);
 await l.click('[data-step="groups"][data-d="-1"]');await l.click(process.argv[2]||'[data-seg="clock"][data-val="1"]').catch(e=>console.log('clock sel?'));await l.waitForTimeout(300);
 await l.screenshot({path:IMG+'leit-neu.png'});
 await l.click('[data-act="create"]');await l.waitForTimeout(1200);await l.screenshot({path:IMG+'leitstand-start.png'});
 await b.close();process.exit(0)})();
