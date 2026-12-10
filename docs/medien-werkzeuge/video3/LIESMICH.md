# Anleitungsvideo „TM Scorer – So geht's“ (für Spieler von 5 bis 80)

3:36 Min., 1920×1080, 30 fps, Stimme Tanja (de-DE-TanjaNeural, −4 %), ruhige selbst erzeugte Musik,
Klick-Geräusche bei jedem Tipp, große eingebrannte Untertitel plus Untertitelspur. Alle Namen erfunden.

Ablauf (alles in diesem Ordner, Werkzeuge aus `../video2` werden mitbenutzt):

1. Texte in `vo.json` ändern, dann `python3 tts.py [szene …]` (braucht `edge-tts`, schreibt `voice/` und `cues.json`).
2. Szenenlängen in `build.py` (Liste `D`) anpassen, Bilder in `scenes.js`; `python3 build.py` baut `tutorial.html`.
   `node shot.js 12 47.5 …` macht Standbilder nach `s/` zum Prüfen.
3. `python3 tl.py` schreibt `timeline.json` (Szenen, Untertitel-Ersetzungen) und `taps.json` (Fingertipps).
4. `python3 audio.py` → `mix.wav`, `untertitel.srt` (etwa 5–10 Min.).
5. Bilder: `node render.js 0 1620` usw., vier Teile parallel (6465 Bilder).
6. `ffmpeg -framerate 30 -i frames/%05d.jpg -i mix.wav -i untertitel.srt -map 0:v -map 1:a -map 2:s -c:v libx264 -preset slow -crf 19 -pix_fmt yuv420p -af loudnorm=I=-14:TP=-1.5:LRA=9 -ar 48000 -c:a aac -b:a 192k -c:s mov_text -metadata:s:s:0 language=ger -movflags +faststart -t 215.5 TM-Scorer-Anleitung.mp4`
