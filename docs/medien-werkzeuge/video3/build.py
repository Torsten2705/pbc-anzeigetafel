import json,re
P=open('../video2/promo.html',encoding='utf-8').read().split('\n')
cues=json.load(open('cues.json'));vo=json.load(open('vo.json'))
def clean(s):
    for a,b in [('T M ','TM '),('Neun-Ball','9-Ball'),('Race to fünf','Race to 5'),('fünf Spiele','5 Spiele'),('P B C','PBC'),('p b c punkt thor siebenundzwanzig punkt d e Schrägstrich Anmeldung','pbc.thor27.de/anmeldung'),('p b c punkt thor siebenundzwanzig punkt d e','pbc.thor27.de')]: s=s.replace(a,b)
    return s
for k in cues:
    for c in cues[k]: c[2]=clean(c[2])
D=[('intro',11.5,'Begrüßung'),('oeffnen',13,'1 · App öffnen'),('waehlen',16.5,'2 · Spiel und Namen'),('race',16,'3 · Bis wie viel?'),('zaehlen',20.5,'4 · Zählen'),('sieg',12.5,'5 · Gewonnen'),('turnier',24.5,'Im Turnier'),('liga',11,'Ligaspieltag'),('anmelden',22.5,'Anmelden'),('live',10,'Spielstände live'),('hilfe',22.5,'Wenn etwas nicht klappt'),('updates',25,'Updates'),('outro',10,'Schluss')]
sc=[];a=0
for k,d,n in D: sc.append({'id':k,'a':round(a,2),'b':round(a+d,2),'n':n,'vo':clean(vo[k])});a+=d
T=round(a,2)
head='\n'.join(P[:39]).replace('<title>Werbevideo TM Scorer</title>','<title>TM Scorer Anleitung</title>')
head=re.sub(r'<meta name="claude:search" content="[^"]*">','<meta name="claude:search" content="Abspielbarer Entwurf eines Erklärvideos für Spieler: Schritt für Schritt App öffnen, Spiel wählen, zählen, Turnier, Liga, Anmeldung, Hilfe und Updates, mit Untertiteln.">',head)
body=f'''
<div class="band">
  <h1>Anleitung TM Scorer · Entwurf</h1>
  <p class="lead">Rund {int(T//60)}:{int(T%60):02d} Minuten zum Mitmachen für alle von 5 bis 80. Ein Finger zeigt jeden Tipp, gold leuchtet, wo man tippen muss, und unten läuft jeder Satz groß als Untertitel mit. Im fertigen Video spricht Tanja den Text, dazu ruhige Musik und Klick-Geräusche. Alle Namen sind erfunden.</p>
  <div class="film" id="film"><div id="stage"></div></div>
  <div class="ctrl"><button id="play">▶ Abspielen</button><input id="scrub" type="range" min="0" max="{T}" step="0.01" value="0" aria-label="Zeit"><span class="tm" id="tm"></span></div>
  <p class="sub" id="sub"></p>
  <div class="ch" id="ch"></div>
</div>
<script>
{{
const T={T};
const SC={json.dumps(sc,ensure_ascii=False)};
const CUES={json.dumps(cues,ensure_ascii=False)};
'''
helpers='\n'.join(P[62:104])
scenes=open('scenes.js',encoding='utf-8').read()
tail='\n'.join(P[283:311])
# Untertitel einbrennen
tail=tail.replace("btn=document.getElementById('play')","pbtn=document.getElementById('play')").replace('btn.onclick','pbtn.onclick').replace("btn.textContent","pbtn.textContent")
tail=tail.replace("stage.innerHTML=`","const vs=s.id==='intro'?3:.8,cs=CUES[s.id]||[];let cur=null;for(const c of cs)if(lt>=vs+c[0]-.05&&lt<vs+c[1]+.4)cur=c;\n  const subt=cur?`<div style=\"left:0;top:948px;width:1920px;height:132px;background:linear-gradient(transparent,rgba(0,0,0,.75) 30%)\"></div><div style=\"left:160px;top:968px;width:1600px;text-align:center;font:700 ${cur[2].length>70?44:52}px/1.15 Barlow,sans-serif;color:#fff;text-shadow:0 3px 10px #000\">${cur[2]}</div>`:'';\n  stage.innerHTML=`")
tail=tail.replace("${grain}`","${subt}${grain}`")
tail=tail.replace("ch.innerHTML=SC.map((s,i)=>`<button class=\"c\" data-i=\"${i}\"><div class=\"t\">${s.n}<span>${fmt(s.a)}–${fmt(s.b)}</span></div><p>${s.vo?'„'+s.vo+'“':'Nur Musik und Effekte.'}</p><div class=\"fx\">${s.fx}</div></button>`).join('');","ch.innerHTML=SC.map((s,i)=>`<button class=\"c\" data-i=\"${i}\"><div class=\"t\">${s.n}<span>${fmt(s.a)}–${fmt(s.b)}</span></div><p>„${s.vo}“</p></button>`).join('');")
tail=tail.replace("SC[i].vo?`<b>Sprecherin:</b> ${SC[i].vo}`:'<b>Intro:</b> nur Musik und Effekte'","`<b>Tanja:</b> ${SC[i].vo}`").replace('t=6.5;show();','t=2.6;show();')
open('tutorial.html','w',encoding='utf-8').write(head+body+helpers+'\n'+scenes+'\n'+tail+'\n</script>\n')
print(T)
