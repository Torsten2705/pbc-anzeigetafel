const {chromium}=require('playwright');const fs=require('fs');
const B=__dirname;const H=B+'/html/',P=B+'/png/';fs.mkdirSync(P,{recursive:true});
(async()=>{const b=await chromium.launch();
 const big=await (await b.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:2})).newPage();
 const sm=await (await b.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1})).newPage();
 const only=process.argv[2];
 for(const f of fs.readdirSync(H).sort()){if(only&&!f.includes(only))continue;
  const bg=f.startsWith('bg_');const p=bg?big:sm;
  await p.goto('file://'+H+f);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(150);
  await p.screenshot({path:P+f.replace('.html','.png'),omitBackground:!bg});}
 await b.close()})();
