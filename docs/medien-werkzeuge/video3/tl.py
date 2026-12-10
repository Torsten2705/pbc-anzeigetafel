# timeline.json und taps.json aus build.py und scenes.js
import json,re
b=open('build.py',encoding='utf-8').read()
cl=eval(re.search(r"for a,b in (\[.*?\]): s=s.replace",b).group(1))
D=eval(re.search(r"D=(\[.*?\])\n",b).group(1))
sc=[];a=0
for k,d,n in D: sc.append(dict(id=k,a=round(a,2),b=round(a+d,2)));a+=d
json.dump(dict(T=round(a,2),scenes=sc,clean=cl),open('timeline.json','w'),ensure_ascii=False,indent=1)
s=open('scenes.js',encoding='utf-8').read();bl=re.split(r'\nS\.(\w+)=t=>',s)
json.dump({bl[i]:[float(x) for x in re.findall(r'\[(\d+\.?\d*),\.\.\.(?:SP|PS)\([^)]*\),1\]',bl[i+1])] for i in range(1,len(bl),2)},open('taps.json','w'))
print(round(a,2))
