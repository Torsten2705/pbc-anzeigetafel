import subprocess,os,sys
P=os.environ.get('HTTPS_PROXY','')
V={
 'hook':'Kreide. Queue. Volle Konzentration. Und wer schreibt mit? Niemand mehr.',
 'tafel':'Die Anzeigetafel am Tisch: Acht-, Neun-, Zehn-Ball, Vierzehn-eins, One Pocket und Bank Pool. Ein Tipp pro Rack, große Zahlen, auch ohne Internet.',
 'wechsel':'Die Turnierleitung ruft ein Spiel auf, und das Tablet am Tisch wechselt von selbst ins Turnier.',
 'turnier':'Auslosen oder selbst setzen. K.O., Doppel-K.O. oder Gruppen. Der Turnierbaum füllt sich live, Spiel für Spiel.',
 'liga':'Ligaspieltag? Aufstellung, Ergebnisse und Spielbericht, fertig zum Drucken.',
 'live':'Und alle sind dabei: auf dem großen Monitor, im Livestream und auf jedem Handy.',
 'stat':'Dazu die Vereinsstatistik: Wer gewinnt gegen wen?',
 'outro':'T M Scorer. Die App des P B C Gelnhausen.'}
rate=sys.argv[1] if len(sys.argv)>1 else '+0%'
for k,t in V.items():
  out=f'voice/{k}.mp3'
  for i in range(4):
    r=subprocess.run(['edge-tts','--proxy',P,'--voice','de-DE-TanjaNeural',f'--rate={rate}','--text',t,'--write-media',out],capture_output=True,text=True)
    if r.returncode==0 and os.path.getsize(out)>1000:break
    print('retry',k,r.stderr[-200:])
  d=subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',out],capture_output=True,text=True).stdout.strip()
  print(k,d,flush=True)
