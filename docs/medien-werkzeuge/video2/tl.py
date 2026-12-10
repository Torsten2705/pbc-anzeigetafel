# timeline.json aus promo.html (Szenen) + Sprachdateien
import re,json,sys
s=open('promo.html').read()
sc=[dict(id=m[0],a=float(m[1]),b=float(m[2])) for m in re.findall(r"\{id:'(\w+)',a:([\d.]+),b:([\d.]+)",s)]
vo={m[0]:m[1] for m in re.findall(r"\{id:'(\w+)',a:[\d.]+,b:[\d.]+,n:'[^']*',vo:'([^']*)'",s)}
T=float(re.search(r"const T=([\d.]+);",s).group(1))
OFF=dict(hook=.2,tafel=.6,wechsel=.8,turnier=.6,liga=.6,live=.6,stat=.5,outro=2.6)
hw=json.loads(sys.argv[1]) if len(sys.argv)>1 else {}
json.dump(dict(T=T,scenes=sc,voice={k:[OFF[k],f'voice/{k}.mp3',vo[k]] for k in OFF},hookWords=hw.get('w',[.3,1.6,2.7,4.9]),hookNiemand=hw.get('n',6.7)),open('timeline.json','w'),indent=1)
print(T,len(sc))
