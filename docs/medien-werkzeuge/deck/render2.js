const {chromium}=require('playwright');
const B='/tmp/claude-0/-home-user/872375da-6c5f-5794-804e-1d9b9aab2910/scratchpad/pdf';
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.goto('file://'+B+'/deck2.html');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(800);
if(!process.argv[2])await p.pdf({path:'/home/user/pbc-anzeigetafel/docs/PBC-App-Tafel-Liga-Turnier.pdf',width:'1920px',height:'1080px',printBackground:true});
const over=await p.$$eval('section',ss=>ss.map(s=>{const r=s.getBoundingClientRect();let mb=0,mr=0;for(const e of s.querySelectorAll('*')){if(e.closest('aside')||e.classList.contains('cover-logo'))continue;const q=e.getBoundingClientRect();mb=Math.max(mb,q.bottom-r.top);mr=Math.max(mr,q.right-r.left)}return [s.id,Math.round(mb),Math.round(mr)]}));
console.log('zu hoch/breit:',over.filter(x=>x[1]>1040||x[2]>1900).map(x=>x.join(':')).join(' ')||'keine');
const s=await p.$$('section');for(let i=0;i<s.length;i++)await s[i].screenshot({path:B+`/d2-${String(i+1).padStart(2,'0')}.png`});
await b.close()})();
