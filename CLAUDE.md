# CLAUDE.md

Projekt des PBC Gelnhausen e.V.: Billard-Anzeigetafel und Turnierbetrieb.
**Vor jeder Arbeit `HANDOFF.md` lesen** – dort stehen Ziel, Entscheidungen,
Aufbau, Befehle und offene Punkte.

- Mit dem Nutzer auf Deutsch sprechen, Oberfläche auf Deutsch.
- Nichts davon in das Repository `thor` legen.
- Nach Änderungen: `cd server && npm test`, bei Änderungen an `server/public`
  oder `server/src` auch `node tools/build-demo.js` ausführen.
- `HANDOFF.md` aktuell halten, wenn sich Entscheidungen oder Stand ändern.
- **Präsentation und Handbuch immer aktuell halten, ohne nachzufragen** (Wunsch des
  Nutzers): Ändert sich etwas Sichtbares an der App, auch `docs/PBC-Turnier-App-Praesentation.pdf`
  (und das Claude-Artifact der Präsentation) sowie `docs/Anleitung-PBC-App.pdf` nachziehen, ebenso die Präsentation
  `docs/PBC-App-Tafel-Liga-Turnier.pdf` mit ihrem Artifact (Werkzeuge in `docs/medien-werkzeuge/`).
