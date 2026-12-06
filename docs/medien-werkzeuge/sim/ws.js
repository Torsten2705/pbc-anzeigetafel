const WebSocket=require('/home/user/pbc-anzeigetafel/server/node_modules/ws');
module.exports=()=>new Promise(ok=>{const ws=new WebSocket('ws://localhost:3999/ws');let ref=0;const pend={};const o={st:null};
ws.on('message',d=>{const m=JSON.parse(d);if(m.t==='state'){o.st=m.state;return}const p=pend[m.ref];if(p){delete pend[m.ref];m.t==='err'?p.rej(new Error(m.msg)):p.res(m)}});
o.send=m=>new Promise((res,rej)=>{m.ref=++ref;pend[m.ref]={res,rej};ws.send(JSON.stringify(m))});
o.A=x=>o.send({t:'admin',pin:'4711',...x});o.T=x=>o.send({t:'table',...x});
o.wait=ms=>new Promise(r=>setTimeout(r,ms));o.ms=()=>Object.values(o.st.current.matches);o.close=()=>ws.close();
ws.on('open',async()=>{await o.wait(300);ok(o)})});
