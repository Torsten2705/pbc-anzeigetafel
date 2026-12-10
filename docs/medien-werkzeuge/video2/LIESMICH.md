# Werbevideo „TM Scorer“ (Dezember 2026, ca. 1:37 Min.)

Bild und Ton werden komplett erzeugt, keine Screenshots, keine fremde Musik.

- `promo.html` ist Entwurf und Bildquelle zugleich: Szenen, Zeitleiste (`SC`) und Sprechtexte.
  Im Browser abspielbar (Artifact https://claude.ai/artifact/GM1Hzuu5WU1vjmS69SHP9y).
- `tts.py`: Sprache je Szene mit edge-tts, Stimme **de-DE-TanjaNeural** (vom Nutzer gewählt).
  In der Cloud-Sitzung `--proxy "$HTTPS_PROXY"`, Host speech.platform.bing.com. Für öffentliche
  Werbung mit sicherer Lizenz dieselbe Stimme über Azure Speech erzeugen.
- `tl.py`: schreibt `timeline.json` aus `promo.html` (Szenen, Sprechbeginn je Szene, Effektzeiten im Aufhänger).
- `audio.py`: Musik (124 BPM, Am–F–C–G), Soundeffekte (Anstoß, Wusch, Druckwelle …), Ducking, Untertitel → `mix.wav`.
- `render.js`: Bilder mit Playwright, 30 fps, z. B. viermal parallel `node render.js 0 724` usw.

```bash
python3 tts.py && python3 tl.py '{"w":[0.3,1.7,2.9,5.26],"n":7.3}' && python3 audio.py
for i in 0 1 2 3; do node render.js $((i*724)) $(((i+1)*724)) & done; wait
ffmpeg -framerate 30 -i frames/%05d.jpg -i mix.wav -i untertitel.srt -map 0:v -map 1:a -map 2:s \
  -c:v libx264 -preset slow -crf 19 -pix_fmt yuv420p -af loudnorm=I=-14:TP=-1.5:LRA=9 -ar 48000 \
  -c:a aac -b:a 192k -c:s mov_text -movflags +faststart -t 96.5 TM-Scorer-Werbevideo.mp4
```

Ändert sich der Sprechtext, die Satzzeiten des Aufhängers mit `edge-tts --write-subtitles` neu messen
und in `promo.html` (Szene `hook`) sowie beim Aufruf von `tl.py` anpassen. Nur erfundene Namen verwenden.
