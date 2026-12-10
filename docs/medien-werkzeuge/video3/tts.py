import json,subprocess,os
P=os.environ.get('HTTPS_PROXY','');import sys;V=json.load(open('vo.json'));out=json.load(open('cues.json'));ONLY=sys.argv[1:]
for k,t in V.items():
  if ONLY and k not in ONLY:continue
  f=f'voice/{k}.mp3';s=f'voice/{k}.srt'
  for i in range(4):
    r=subprocess.run(['edge-tts','--proxy',P,'--voice','de-DE-TanjaNeural','--rate=-4%','--text',t,'--write-media',f,'--write-subtitles',s],capture_output=True,text=True)
    if r.returncode==0 and os.path.getsize(f)>1000:break
  cues=[]
  for b in open(s).read().strip().split('\n\n'):
    l=b.split('\n');a,e=l[1].split(' --> ');ts=lambda x:int(x[:2])*3600+int(x[3:5])*60+float(x[6:].replace(',','.'))
    cues.append([round(ts(a),2),round(ts(e),2),' '.join(l[2:])])
  out[k]=cues;print(k,cues[-1][1],[c[0] for c in cues])
json.dump(out,open('cues.json','w'),ensure_ascii=False,indent=1)
