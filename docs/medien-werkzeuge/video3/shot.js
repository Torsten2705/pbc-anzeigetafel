const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+__dirname+'/tutorial.html');await p.addStyleTag({content:'.band{max-width:none;padding:0}.film{border-radius:0;width:1920px}h1,.lead,.ctrl,.sub,.ch{display:none}'});
for(const t of process.argv.slice(2)){await p.evaluate(t=>window.__frame(t),+t);await p.screenshot({path:`s/${t}.jpg`,clip:{x:0,y:0,width:1920,height:1080},type:'jpeg',quality:60})}
console.log(errs.join('\n')||'ok');await b.close()})();
