// Rendert promo.html Bild für Bild: node render.js <von> <bis> (Bildnummern, 30 fps) -> frames/00000.jpg
const {chromium}=require('playwright');const fs=require('fs');
const F='/home/user/pbc-anzeigetafel/server/public/tafel/fonts/';
const ff=(fam,w,f)=>`@font-face{font-family:'${fam}';font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(F+f).toString('base64')})}`;
const FONTS=ff('Saira Condensed',500,'saira-condensed-latin-500-normal.woff2')+ff('Saira Condensed',700,'saira-condensed-latin-700-normal.woff2')+ff('Saira Condensed',800,'saira-condensed-latin-800-normal.woff2')+
 ff('Barlow',400,'barlow-latin-400-normal.woff2')+ff('Barlow',600,'barlow-latin-600-normal.woff2')+ff('Barlow',700,'barlow-latin-700-normal.woff2');
(async()=>{const a=+process.argv[2],b=+process.argv[3];fs.mkdirSync(__dirname+'/frames',{recursive:true});
 const br=await chromium.launch();const p=await br.newPage({viewport:{width:1920,height:1080}});
 await p.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
 await p.goto('file://'+__dirname+'/tutorial.html');await p.addStyleTag({content:FONTS+'.film{position:fixed!important;left:0;top:0;width:1920px!important;height:1080px;z-index:9;border-radius:0!important}#stage{transform:none!important}body{margin:0}'});
 await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);
 const st=p.locator('#stage');
 for(let f=a;f<b;f++){await p.evaluate(t=>window.__frame(t),f/30);
   await p.screenshot({path:`${__dirname}/frames/${String(f).padStart(5,'0')}.jpg`,type:'jpeg',quality:93,clip:{x:0,y:0,width:1920,height:1080}})}
 await br.close()})();
