#!/usr/bin/env python3
# Erzeugt die Folien der Präsentation "Die PBC-App" (Tafel, Ligaspieltag, Turnier)
import json, os
from PIL import Image
B = os.path.dirname(os.path.abspath(__file__))
IMG = os.path.join(B, '..', 'deck2-img')
P = os.path.join(B, 'project')
os.makedirs(P + '/slides', exist_ok=True)

def img(name, alt, w=None, h=None, cls='shot', extra=''):
    f = [x for x in os.listdir(IMG) if x.rsplit('.', 1)[0] == name][0]
    iw, ih = Image.open(os.path.join(IMG, f)).size
    if w and h:  # in Box einpassen
        s = min(w / iw, h / ih)
    elif w:
        s = w / iw
    else:
        s = h / ih
    return f'<img class="{cls}" src="@{f}" alt="{alt}" style="width:{round(iw*s)}px;height:{round(ih*s)}px{extra}">'

def head(eyebrow, title):
    return f'<div class="head"><p class="eyebrow">{eyebrow}</p><h2>{title}</h2></div>'

def ul(items, cls='points'):
    return f'<ul class="{cls}">' + ''.join(f'<li>{i}</li>' for i in items) + '</ul>'

def ol(items):
    return '<ol class="steps">' + ''.join(f'<li>{i}</li>' for i in items) + '</ol>'

S = []  # (id, html)
def slide(sid, inner, note, cls=''):
    c = f' class="{cls}"' if cls else ''
    S.append((sid, f'<section id="{sid}"{c}>\n{inner}\n<aside>{note}</aside>\n</section>\n'))

def sl(sid, eyebrow, title, image, right, note, cls='light', gap=64):
    slide(sid, split(eyebrow, title, image, right, gap), note, cls)

def split(eyebrow, title, image, right, gap=64, left_first=True):
    a, b = (image, f'<div class="col">{right}</div>')
    inner = head(eyebrow, title) + f'\n<div class="split" style="gap:{gap}px">' + (a + b if left_first else b + a) + '</div>'
    return inner

def chap(sid, num, title, lead, note):
    slide(sid, f'<p class="big">{num}</p><h1 style="font-size:112px">{title}</h1><p class="lead" style="width:1400px">{lead}</p>', note, 'blue')

# ---------------------------------------------------------------- Start
slide('cover', img('logo', 'Wappen des PBC Gelnhausen e.V.', 340, 340, 'cover-logo') +
      '<div style="flex:1"></div><p class="eyebrow">PBC Gelnhausen e.V. · Stand Dezember 2026</p>'
      '<h1 style="width:1350px">Die PBC-App</h1>'
      '<p class="lead" style="width:1350px">Zähltafel, Ligaspieltag und Turnier: so funktioniert alles, mit und ohne Internet</p>'
      '<p class="body" style="color:#EEF3F9">pbc.thor27.de</p>',
      'Diese Präsentation zeigt Schritt für Schritt, wie die App im Vereinsheim benutzt wird: zuerst die Zähltafel, dann der Ligaspieltag mit Spielbericht und 14.1-Bogen, zum Schluss ein komplett durchgespieltes Beispielturnier. Alle Namen sind erfunden.')

slide('inhalt', head('Überblick', 'Drei Bereiche, eine App') +
      '<div class="cards">'
      '<div class="card"><p class="tag">1 · Zähltafel</p><h3>Jedes Spiel zählen</h3><p class="body">Training, Freundschaftsspiel, Vereinsstatistik. 8-, 9-, 10-Ball, 14.1, One Pocket, Bank Pool. Läuft auch ohne Internet.</p></div>'
      '<div class="card"><p class="tag">2 · Ligaspieltag</p><h3>Heimspiele der 5 Mannschaften</h3><p class="body">Aufstellen, an den Tablets spielen, HPBV-Spielbericht und 14.1-Bogen fertig ausgefüllt drucken.</p></div>'
      '<div class="card"><p class="tag">3 · Turnier</p><h3>Von der Anmeldung bis zum Sieger</h3><p class="body">Online-Anmeldung, Auslosung, Spiele kommen von selbst an die Tische, live auf Fernseher und Handy.</p></div>'
      '</div><p class="hub">Alles läuft im Browser über pbc.thor27.de. Keine App aus dem App-Store, kein Konto für Spieler.</p>',
      'Die drei Bereiche greifen ineinander: Die Tablets an den 6 Tischen sind gleichzeitig Zähltafel, Liga-Tablet und Turnier-Tablet. Was dort gezählt wird, landet in der Statistik, im Spielbericht oder im Turnierbaum.')

# ---------------------------------------------------------------- Tafel
chap('k-tafel', '1', 'Die Zähltafel', 'Für jedes Spiel im Vereinsheim: Training, Freundschaftsspiel, Vereinsstatistik',
     'Die Tafel ist der einfachste Teil der App. Jedes Tablet kann jederzeit als Anzeigetafel benutzt werden, auch wenn gerade kein Turnier läuft.')

sl('tafel-start', 'Zähltafel · Schritt für Schritt', 'Ein Spiel in 30 Sekunden starten',
      img('tafel-setup', 'Tafel: Spiel auswählen, Namen Anna und Ben, Race to 3, Wechselbreak, Spiel starten', 1000, 680),
      ol(['Auf das Symbol <b>„TM Scorer“</b> tippen',
          'Spiel wählen: 8-, 9-, 10-Ball, 14.1, One Pocket oder Bank Pool',
          '<b>Namen</b> eintippen: nach den ersten Buchstaben den Vorschlag antippen (grüner Haken), einen Gast ganz eintippen',
          '<b>Race to</b> wählen, Winner- oder Wechselbreak',
          '<b>SPIEL STARTEN</b> tippen']),
      'Alles Wichtige ist auf einer Seite. Die Schnellwahl stellt das Race to für beide Spieler gleich ein. Wer zuerst anstößt, wird angetippt oder ausgestoßen.')

sl('tafel-zaehlen', 'Zähltafel · 8-, 9- und 10-Ball', 'Große Zahlen, ein Tipp pro Rack',
      img('tafel-spiel', 'Tafel im 9-Ball: Anna 2, Ben 1, Rack 4, Anstoß bei Ben', 1000, 680),
      ul(['<b>„+ Rack gewonnen“</b> unter dem Namen des Gewinners',
          'Die Tafel zeigt, wer anstößt, und wechselt selbst',
          'Fouls in Folge zählen, Warnung vor dem 3. Foul (9/10-Ball)',
          'Auf Wunsch mit <b>Shot Clock</b>',
          'Vertippt? Der runde Pfeil oben nimmt den letzten Tipp zurück']),
      'Die Tafel füllt jeden Bildschirm. Am Ende erscheint der Sieger groß, „Revanche“ startet sofort die nächste Partie mit denselben Spielern, „Neues Spiel“ mit leeren Namen.')

sl('tafel-141', 'Zähltafel · 14.1 endlos', 'Nur antippen, wie viele Kugeln noch liegen',
      img('tafel-141', '14.1-Tafel: Mia gegen Tom, Ziel 100, Kugeln 1 bis 15 zum Antippen', 1000, 680),
      ul(['Nach jeder Aufnahme die Zahl der <b>Kugeln auf dem Tisch</b> antippen',
          '„1 · Neuaufbau“: Kugeln werden gutgeschrieben, es wird neu aufgebaut',
          '<b>Aufnahme beendet</b>, <b>Foul −1</b>, <b>Break-Foul −2</b>, 3. Foul in Folge −15',
          'Aufnahmen, Höchstserie und Schnitt rechnet die Tafel',
          'Ziel erreicht? Auf Wunsch weiterspielen']),
      'Bei 14.1 muss niemand rechnen. Wer vergisst, den Neuaufbau zu tippen, tippt einfach die neue Zahl, die Tafel rechnet den Neuaufbau mit.')

sl('statistik', 'Mit Internet · Vereinsstatistik', 'Jedes Vereinsspiel zählt',
      img('statistik', 'Vereinsstatistik: Verlauf der Siegquote eines Spielers', 960, 620),
      ul(['Stehen <b>beide Spieler in der Vereinsliste</b>, speichert die Tafel das Spiel am Ende von selbst',
          'Unten steht dann grün „Zählt für die Vereinsstatistik“',
          'Spielt ein <b>Gast</b> mit, wird ganz normal gezählt, nur ohne Statistik',
          'Mitglied fehlt in der Liste? Am Tablet <b>„+ als Vereinsmitglied eintragen“</b>, zählt sofort',
          'Ansehen auf Handy oder Computer: <b>pbc.thor27.de/statistik</b>']),
      'Die Statistik zeigt Siege, Niederlagen, den Verlauf und bei 14.1 den Schnitt. Turnier- und Ligapartien sollen später ebenfalls einfließen, das ist noch ein offener Punkt.')

slide('internet', head('Mit und ohne Internet', 'Was geht wann?') +
      '<table class="rules" style="font-size:25px">'
      '<tr><th style="width:27%">Funktion</th><th style="width:36%">Mit Internet</th><th>Ohne Internet (WLAN weg)</th></tr>'
      '<tr><td><b>Zähltafel</b></td><td>✓ läuft</td><td>✓ läuft weiter, startet auch ohne Internet</td></tr>'
      '<tr><td><b>Vereinsstatistik</b></td><td>✓ wird sofort gespeichert</td><td>wird im Tablet <b>gemerkt</b> und geht von allein raus, sobald das Internet wieder da ist</td></tr>'
      '<tr><td><b>Turnier- und Ligapartie am Tisch</b></td><td>✓ kommt von selbst aufs Tablet, jeder Tipp ist sofort überall</td><td>Tablet <b>zählt weiter</b> und speichert die Tipps („Kein WLAN · 2 gespeichert“), schickt sie nach</td></tr>'
      '<tr><td><b>Neue Partie an den Tisch</b></td><td>✓ automatisch, das Tablet piept</td><td>kommt erst, wenn das Tablet wieder verbunden ist</td></tr>'
      '<tr><td><b>Fernseher, Monitore, Handy</b></td><td>✓ live</td><td>zeigen den neuen Stand, sobald das Tablet nachgeschickt hat</td></tr>'
      '<tr><td><b>Anmeldung, Spielbericht drucken</b></td><td>✓</td><td>✗ braucht Internet</td></tr>'
      '</table>'
      '<p class="body" style="font-size:26px"><b>Wichtig:</b> Turnier-Tablet ohne WLAN nicht neu laden. Die gespeicherten Tipps bleiben aber auch dann erhalten.</p>',
      'Die App ist für wackliges WLAN gebaut. Kein Tipp geht verloren: Jede Eingabe hat eine Kennung und wird vom Server nur einmal gezählt. Der Server sichert außerdem jede Minute das laufende Turnier und jeden laufenden Spieltag.', 'light')

def quad(items):
    h = '<div style="display:grid;grid-template-columns:1fr 1fr;gap:36px 48px;align-content:center;flex:1">'
    for name, alt, cap in items:
        h += f'<div style="display:flex;gap:24px;align-items:center">{img(name, alt, 440, 306)}<p class="body" style="font-size:25px;color:var(--ink);flex:1">{cap}</p></div>'
    return h + '</div>'

slide('ohne-internet', head('Ohne Internet', 'Kein WLAN? Weiterspielen!') + quad([
      ('tafel-offline', 'Tafel ohne Internet: Tom gewinnt, für die Statistik gemerkt', '<b>Tafel:</b> „Für die Vereinsstatistik gemerkt, wird übertragen, sobald WLAN da ist.“'),
      ('tafel-ende', 'Tafel mit Internet: Anna gewinnt, in der Statistik gespeichert', '<b>Tafel mit Internet:</b> „In der Vereinsstatistik gespeichert.“'),
      ('tisch-offline', 'Turnier-Tablet mit gelbem Schild Kein WLAN, 2 gespeichert', '<b>Turnier-Tablet:</b> gelbes Schild „Kein WLAN · 2 gespeichert“, es wird weitergezählt'),
      ('tisch-online', 'Turnier-Tablet wieder verbunden, Stand 2 zu 1 ist übertragen', '<b>WLAN wieder da:</b> grüner Punkt, die 2 Tipps sind beim Server, nichts ging verloren')]),
      'Die Bilder stammen aus einem echten Test: Der Server wurde mitten in der Partie abgeschaltet, am Tablet wurden zwei Racks eingetragen, dann wurde der Server wieder gestartet. Der Stand 2 zu 1 kam vollständig an.', 'light')

# ---------------------------------------------------------------- Liga
chap('k-liga', '2', 'Der Ligaspieltag', 'Heimspiele unserer 5 Mannschaften: aufstellen, an den Tablets spielen, Spielbericht und 14.1-Bogen drucken',
     'Die Ligaspieltage haben eine eigene Seite: pbc.thor27.de/liga. Jeder Spielführer sieht nur seine Mannschaft.')

slide('liga-ablauf', head('Ligaspieltag', 'So läuft ein Heimspieltag') +
      '<div class="flow">'
      '<div class="step"><p class="num">1</p><h3>Anmelden</h3><p class="body">Spielführer tippt seine Mannschaft und gibt seine PIN ein. Spieltag starten.</p></div><x-shape kind="arrow-right" class="arrow"></x-shape>'
      '<div class="step"><p class="num">2</p><h3>Aufstellen</h3><p class="body">Spieler aus dem Mannschaftspass antippen, Tische wählen.</p></div><x-shape kind="arrow-right" class="arrow"></x-shape>'
      '<div class="step"><p class="num">3</p><h3>Spielen</h3><p class="body">Partien kommen von selbst aufs Tablet. Zählen, beide bestätigen.</p></div><x-shape kind="arrow-right" class="arrow"></x-shape>'
      '<div class="step"><p class="num">4</p><h3>2. Durchgang</h3><p class="body">Nach 4 Partien wird neu aufgestellt, gleiche Schritte.</p></div><x-shape kind="arrow-right" class="arrow"></x-shape>'
      '<div class="step"><p class="num">5</p><h3>Drucken</h3><p class="body">Spielbericht und 14.1-Bogen fertig ausgefüllt. Ergebnis in VeVeTo.</p></div>'
      '</div><p class="hub">8 Partien in 2 Durchgängen: 14.1 · 8-Ball · 9-Ball · 10-Ball, dann 14.1 · 8-Ball · 10-Ball · 9-Ball</p>',
      'Die folgenden Bilder stammen aus einem simulierten Spieltag PBC Gelnhausen 2 gegen 1. PBC Gießen 1986 1 in der Verbandsliga. Die Spielernamen sind erfunden.')

sl('liga-start', 'Ligaspieltag · Schritt 1', 'Eigene Seite je Mannschaft',
      img('liga-login', 'Eigene Seite der 2. Mannschaft: nur der Name der Mannschaft und das Feld für ihre PIN', 1000, 600),
      ol(['Jede Mannschaft hat ihren <b>eigenen Link</b>: <b>pbc.thor27.de/liga/1</b> bis <b>/liga/5</b>',
          'Dort öffnet nur die <b>PIN dieser Mannschaft</b>',
          'Man sieht nur den <b>eigenen Spielplan</b>',
          'Beim heutigen Heimspiel <b>„Spieltag starten“</b> tippen']),
      'Die Ligaspieltage sind von der Turnierleitung getrennt: Auf pbc.thor27.de/leitung gibt es keine Mannschaften mehr. Die Nummer im Link ist die Mannschaft, also haben auch die 3. und 4. Mannschaft in derselben Landesliga getrennte Seiten. Der Vorstand sieht auf /liga/admin mit der Admin-PIN alle Mannschaften und vergibt die Start-PINs; der Sportwart kommt mit seiner eigenen PIN dazu, wenn er unter „Zugänge“ das Liga-Recht hat. Alle 44 Heimspiele der Saison kommen aus VeVeTo.')

sl('liga-aufstellung', 'Ligaspieltag · Schritt 2', 'Aufstellen: Heim verdeckt, dann Gast',
      img('liga-verdeckt', 'Aufstellung Schritt 2: Heimspieler als gelbe Punkte verdeckt, rechts klappt die Liste der Gastspieler aus dem Mannschaftspass auf', 1000, 660),
      ul(['<b>Heim zuerst:</b> Spieler aus dem <b>Mannschaftspass</b> antippen, Tisch wählen, <b>verdeckt speichern</b>',
          'Die Heimnamen sind jetzt <b>●●●●●●</b>, überall',
          '<b>Dann der Gast:</b> trägt seine 4 Spieler ein',
          'Erst dann <b>aufdecken</b>: alle sehen beide Seiten, die Partien gehen an die Tische',
          'In beiden Durchgängen gleich']),
      'So kann sich der Gast nicht nach unserer Aufstellung richten. Die verdeckten Namen schickt der Server an niemanden, auch nicht an Fernseher, Monitore oder Tablets. Heim neu aufstellen geht nur mit der PIN der Mannschaft. Ersatzspieler trägt man unten in der Liste ein. Wer die Disziplin heute schon gespielt hat, ist ausgegraut. Fehlt ein Spieler, kreuzt man „tritt zu dritt an“ an, dann werden Partie 4 und 8 nach der Sportordnung gestrichen.')

sl('liga-tisch', 'Ligaspieltag · Schritt 3', 'Am Tablet: Heim immer links',
      img('liga-tisch141', 'Tablet an Tisch 1 im 14.1: Emil Nolte, Heim, 47 gegen Finn Lorenz, Gast, 30', 1000, 660),
      ul(['Die Partien erscheinen <b>von selbst</b> an den gewählten Tischen',
          'Ausspielziele der Liga sind hinterlegt, z. B. 14.1 auf 100, 9-Ball Race to 7',
          'Bei 14.1 schreibt das Tablet <b>jede Aufnahme</b> mit',
          'Am Ende <b>bestätigen beide Spieler</b> mit ihrem Namen',
          'Haben zwei Partien denselben Tisch, kommt die zweite automatisch danach']),
      'Unter jedem Namen steht „Heim“ oder „Gast“ mit dem Mannschaftsnamen. So landet jedes Ergebnis auf der richtigen Seite im Spielbericht. Turnier und Ligaspieltag können gleichzeitig laufen, kein Tisch wird doppelt vergeben.')

sl('liga-live', 'Ligaspieltag · Schritt 4', 'Live-Stand und 2. Durchgang',
      img('liga-durchgang2', 'Ligaseite: Punkte 2 zu 2, Spiele 17 zu 13, Aufstellung 2. Durchgang', 1000, 660),
      ul(['Oben live: <b>Punkte</b>, <b>Spiele</b>, fertige Partien',
          'Sind die 4 Partien des 1. Durchgangs fertig, erscheint die <b>Aufstellung für den 2. Durchgang</b>',
          'Ergebnis falsch? „Ergebnis“ tippen und von Hand korrigieren',
          'Die Monitore im Vereinsheim zeigen den Ligastand mit']),
      'Gewertet wird 1 Punkt je Partie. Die Spiele zählen nur aus 8-, 9- und 10-Ball, wie auf dem Spielbericht.')

sl('liga-bericht', 'Ligaspieltag · Schritt 5', 'Spielbericht drucken: schon ausgefüllt',
      img('liga-spielbericht', 'Ausgefüllter HPBV-Spielbericht: Verbandsliga 51, alle 8 Partien mit Pass-Nummern, Ergebnis 5 zu 3', 530, 730),
      ol(['Nach der letzten Partie: <b>„Spielbericht drucken“</b>',
          'Es öffnet sich der <b>original HPBV-Spielbericht</b> mit Logo',
          'Schon eingetragen: Liga, Datum, Mannschaften, Spieler, <b>Pass-Nummern</b>, alle Ergebnisse, bei 14.1 Bälle, Aufnahmen, Höchstserie',
          'Oben <b>„Drucken“</b> tippen, A4',
          'Unterschreiben, Ergebnis wie gewohnt in <b>VeVeTo</b> eintragen']),
      'Der Spielbericht kann auch schon während des Spieltags angesehen werden. Eine leere Vorlage gibt es unter pbc.thor27.de/spielbericht.', gap=80)

sl('liga-bogen', 'Ligaspieltag · 14.1-Bericht', 'Der 14.1-Bogen: jede Aufnahme drin',
      img('liga-bogen141', 'Ausgefüllter Spielbericht 14.1-Endlos: 14 Aufnahmen je Spieler mit Serie und Summe, 73 zu 100', 530, 730),
      ul(['Bei jeder 14.1-Partie gibt es den Knopf <b>„14.1-Bogen“</b>',
          'Original HPBV-Bogen „Spielbericht 14.1-Endlos“',
          'Jede Aufnahme mit <b>Serie</b>, Foulpunkten und <b>Zwischensumme</b>',
          'Anzahl der Kugeln, Aufnahmen, <b>Durchschnitt</b>, <b>Höchstserie</b>',
          '„Anstoß“ zeigt, wer eröffnet hat. Ab der 51. Aufnahme kommt ein zweites Blatt']),
      'Im Beispiel gewinnt Finn Lorenz 100 zu 73 in 14 Aufnahmen, Höchstserie 23. Alles, was am Tablet getippt wurde, steht im Bogen. Auch im Turnier gibt es für jede 14.1-Partie diesen Bogen.', gap=80)

# ---------------------------------------------------------------- Turnier
chap('k-turnier', '3', 'Ein Turnier von A bis Z', 'Simuliert: der „Nikolaus-Cup 9-Ball“ mit 15 Spielern, 3 Gruppen und 6 Tischen',
     'Für diese Folien wurde ein komplettes Turnier auf einem Testserver durchgespielt, mit erfundenen Namen. Jedes Bild ist ein echter Bildschirm der App.')

slide('t-ablauf', head('Nikolaus-Cup 9-Ball · Simulation', 'Der Plan') +
      '<div class="cards">'
      '<div class="card"><p class="tag">Modus</p><h3>Gruppen + K.-o.</h3><p class="body">3 Gruppen mit je 5 Spielern. Die ersten 2 jeder Gruppe und die <b>2 besten Dritten</b> spielen das Viertelfinale.</p></div>'
      '<div class="card"><p class="tag">Spiel</p><h3>9-Ball</h3><p class="body">Gruppe Race to 4, K.-o. Race to 5, Wechselbreak, <b>Shot Clock</b> an.</p></div>'
      '<div class="card"><p class="tag">Umfang</p><h3>15 Spieler · 6 Tische</h3><p class="body">30 Gruppenspiele und 7 K.-o.-Spiele, also 37 Spiele, alle über die Tablets.</p></div>'
      '</div>' +
      '<div class="flow" style="flex:none">' + ''.join(
          f'<div class="step" style="padding:22px 26px"><p class="num" style="font-size:52px">{i+1}</p><p class="body" style="font-size:24px;color:#EEF3F9">{t}</p></div>' + ('<x-shape kind="arrow-right" class="arrow" style="width:40px;height:22px"></x-shape>' if i < 5 else '')
          for i, t in enumerate(['Ausschreiben', 'Anmelden', 'Auslosen', 'Spielen', 'K.-o.-Runde', 'Sieger'])) + '</div>',
      'So sieht der Ablauf an einem echten Turniertag aus. Die Turnierleitung braucht nur einen PC, alles andere passiert an den Tischen.')

sl('t-ausschreibung', 'Turnier · Schritt 1', 'Ausschreiben',
      img('anmeldung', 'Öffentliche Anmeldeseite: Nikolaus-Cup 9-Ball, 13.12.2026, 14 von 24 angemeldet', 960, 720),
      ul(['Unter „Neues Turnier“ <b>„Ausschreiben“</b> wählen',
          'Name, Datum, Uhrzeit, Disziplin, Modus, Startgeld, Meldeschluss, Höchstzahl',
          'Den Link <b>pbc.thor27.de/anmeldung</b> teilen: WhatsApp, Vereinsseite, Aushang',
          'Die Teilnehmerliste ist öffentlich, mit Name und Verein']),
      'Die Ausschreibung erscheint sofort auf der Anmeldeseite und oben auf der Ergebnisseite mit „Jetzt anmelden“.')

sl('t-anmelden', 'Turnier · Schritt 2', 'Spieler melden sich selbst an',
      img('anmelden-form', 'Anmeldeformular: Olga Ott, PBC Gelnhausen, Telefonnummer, Zustimmung angekreuzt', 860, 700),
      ul(['<b>„Anmelden“</b> tippen, Name, Verein, Telefon oder E-Mail',
          '<b>Kein Konto</b>, keine App, eine Minute',
          'Bestätigung mit <b>Abmelde-Code</b>, zum Abmelden reicht auf demselben Gerät ein Tipp',
          'Telefon und E-Mail sieht nur die Turnierleitung, sie werden eine Woche nach dem Turnier gelöscht']),
      'Im Beispiel melden sich 15 Spieler an. Die 15. ist Olga Ott, die sich hier selbst einträgt.')

sl('t-anmeldungen', 'Turnier · Schritt 3', 'Die Turnierleitung sieht alle Anmeldungen',
      img('leit-anmeldungen', 'Turnierleitung, Anmeldungen: Liste mit Name, Verein, Telefon, Knopf Ins Turnier übernehmen', 1020, 650),
      ul(['Liste mit Kontakt für Rückfragen',
          '<b>Nachmelden</b> am Turniertag, <b>Entfernen</b>, Anmeldung schließen',
          'Am Turniertag: <b>„Ins Turnier übernehmen“</b>, alle Namen stehen sofort im Auslosungsformular']),
      'Die Turnierleitung meldet sich auf der Startseite mit ihrem Namen und ihrer eigenen PIN an.')

sl('t-auslosen', 'Turnier · Schritt 4', 'Einstellen und auslosen',
      img('leit-neu', 'Formular Neues Turnier: 9-Ball, Gruppen, 3 Gruppen, 2 weiter, mit besten Dritten auffüllen, Shot Clock an', 1020, 650),
      ul(['Modus <b>Gruppen</b>: 3 Gruppen, 2 kommen weiter',
          '<b>„Mit besten Dritten auffüllen“</b>: 6 direkt + 2 beste Dritte = Viertelfinale',
          'Race to 4, K.-o. Race to 5, Wechselbreak, <b>Shot Clock an</b>',
          'Die App zeigt darunter, was herauskommt',
          '<b>Auslosen</b> oder <b>Selbst setzen</b>: Spieler selbst in den leeren Turnierbaum bzw. die Gruppen eintragen',
          '<b>„Auslosen &amp; starten“</b>']),
      'Andere Modi: Doppel-K.-o. bis zu den letzten 8, Doppel-K.-o. bis zum Finale, einfaches K.-o., Sudden Death. Auch 14.1 und Multiball sind möglich. Statt auszulosen kann die Turnierleitung die Paarungen oder Gruppen mit „Selbst setzen“ auch von Hand festlegen.')

sl('t-leitstand', 'Turnier · Schritt 5', 'Sofort an allen 6 Tischen',
      img('leitstand-start', 'Leitstand: Tisch 1 bis 6 mit aufgerufenen Spielen, rechts 24 wartende Spiele', 1020, 650),
      ul(['Die ersten <b>6 Spiele</b> gehen sofort an Tisch 1 bis 6, die Tablets piepen',
          'Rechts warten die nächsten <b>24 Spiele</b>',
          'Wird ein Tisch frei, kommt das nächste Spiel von selbst',
          'Spieler fehlt? Unter ⋯ „Später spielen“: Spiel geht nach hinten, „Wieder aufrufen“ holt es zurück',
          'Notfalls: Ergebnis von Hand eintragen, Tisch sperren',
          'Jede Minute wird gesichert']),
      'Die Turnierleitung muss nichts verteilen. Die App achtet darauf, dass niemand zwei Spiele gleichzeitig hat und Gruppenspiele gleichmäßig laufen.')

sl('t-kasse', 'Turnier · Kasse', 'Startgeld, Preisgeld, Jackpot',
      img('kasse', 'Kasse: 13 von 14 haben bezahlt, Preisgeld 169 Euro, 69, 50, 25, 25, Jackpot heute 326 Euro, 6 Spieler werden gezogen', 1020, 650),
      ul(['Erst kassieren: abhaken, dann kommen nur die <b>Bezahlten</b> ins Turnier',
          'Von 15 € gehen <b>2 €</b> in den Jackpot, der Rest wird <b>voll ausgespielt</b>: 40 / 30 / 15 / 15 %',
          'Je volle <b>50 €</b> Jackpot wird ein Spieler gezogen, Versuch <b>9-Ball an–aus</b>',
          'Geknackt? Nächstes Turnier ab <b>50 €</b> (vom Verein), sonst wächst er weiter',
          'Nur in der Leitung sichtbar, der Verlauf bleibt gespeichert']),
      'Die Kasse ist nicht öffentlich: Zuschauer, Tablets und Fernseher sehen nicht, wer bezahlt hat. Den Jackpot-Stand kann nur der Admin von Hand korrigieren.')

def duo(a, b):
    return f'<div style="display:flex;gap:40px;justify-content:center">{a}{b}</div>'

slide('t-tisch', head('Turnier · Schritt 6', 'Am Tisch: zählen und bestätigen') +
      duo(img('tisch-start', 'Tablet Tisch 1: Carla Conrad gegen Hans Hahn, Shot Clock 60', 800, 500),
          img('tisch-bestaetigen', 'Carla Conrad gewinnt 4 zu 2, Carla hat bestätigt, Hans muss noch bestätigen', 800, 500)) +
      ul(['Wer das Ausstoßen gewinnt, wird angetippt. Dann pro Rack <b>„+ Rack“</b>, die Shot Clock läuft mit',
          'Am Ende <b>bestätigen beide Spieler</b> mit ihrem Namen. Falsch gezählt? „Letztes Rack zurücknehmen“'], 'points'),
      'Die Shot Clock zeigt 60 Sekunden nach dem Break und 30 je Stoß, eine Verlängerung pro Rack. Fernseher und Stream zeigen sie mit.', 'light')

sl('t-gruppen', 'Turnier · Gruppenphase', 'Auf dem Fernseher im Vereinsheim',
      img('tv-gruppen', 'Fernseher: Gruppentabellen A, B, C, beste Dritte, rechts die 6 laufenden Spiele mit Shot Clock', 1060, 600),
      ul(['<b>pbc.thor27.de/tv</b> auf dem großen Fernseher',
          'Gruppentabellen und <b>„Beste Dritte“</b> live',
          'Rechts: <b>Läuft gerade</b>, mit Stand und Shot Clock',
          'Unten: Als Nächstes und Zuletzt']),
      'Im Beispiel sind 14 von 30 Gruppenspielen gespielt. Der Fernseher wechselt alle 20 Sekunden zwischen Turnierbaum und Tischen.', cls='')

slide('t-dritte', head('Turnier · Gruppen fertig', 'Gruppensieger, Zweite und die besten Dritten') +
      img('pub-gruppen', 'Gruppen A, B, C mit Tabellen und Kasten Beste Dritte: David Dietz und Kai Klein kommen weiter, Nils Neumann nicht', 1664, 560) +
      '<p class="body" style="font-size:28px">3 Gruppen × 2 = 6 Spieler direkt. Für ein volles Viertelfinale fehlen 2: Die <b>besten Dritten</b> rücken nach, nach Siegen, dann Rack-Differenz, dann Racks je Spiel. Hier: <b>David Dietz</b> und <b>Kai Klein</b>. Die K.-o.-Runde startet automatisch.</p>',
      'Das ist die Regel, wie sie im Verein gelebt wird: Bei ungeraden Gruppengrößen wird bis zur vollen K.-o.-Runde mit den besten Dritten aufgefüllt. Abschaltbar ist das mit „Freilose“ im Auslosungsformular.', 'light')

sl('t-ko', 'Turnier · K.-o.-Runde', 'Viertelfinale, Halbfinale, Finale',
      img('tv-halbfinale', 'Fernseher: Turnierbaum, Viertelfinale beendet, Halbfinale Eva Engel gegen Lisa Lang läuft an Tisch 2', 1060, 600),
      ul(['Der <b>Turnierbaum</b> füllt sich von selbst',
          'Laufende Spiele sind grün umrandet, mit Tisch',
          'K.-o. jetzt <b>Race to 5</b>',
          'Wer verliert, wird grau']),
      'Viertelfinale: Anna Albrecht 5:2 Kai Klein, Carla Conrad 5:3 Olga Ott, Eva Engel 5:1 David Dietz, Lisa Lang 5:2 Gina Gross. Halbfinale: Carla Conrad 5:3 Anna Albrecht, Lisa Lang 5:2 Eva Engel.', cls='')

sl('t-sieger', 'Turnier · Finale', 'Turniersiegerin: Carla Conrad',
      img('tv-ende', 'Fernseher: Turniersieger Carla Conrad, Finale 5 zu 2 gegen Lisa Lang', 1060, 600),
      ul(['Finale an Tisch 1: <b>Carla Conrad 5 : 2 Lisa Lang</b>',
          'Alle 37 Spiele über die Tablets',
          'Der Sieger erscheint auf Fernseher, Monitoren und Ergebnisseite',
          'Danach „Turnier beenden“, das Ergebnis bleibt im <b>Archiv</b>']),
      'Carla Conrad kam als Gruppenzweite weiter und hat danach alle K.-o.-Spiele gewonnen.', cls='')

slide('t-zuschauer', head('Für alle, die zuschauen', 'Handy, Monitore, Livestream') +
      '<div class="split" style="gap:48px">' +
      img('handy-ko', 'Handy: Ergebnisseite mit Turniersieger und K.-o.-Runde', 380, 720) +
      img('monitor-ov', 'Monitor Übersicht: alle 6 Tische mit Stand, Als Nächstes, Zuletzt beendet', 760, 428) +
      '<div class="col">' + ul(['<b>pbc.thor27.de</b>: Tische, Gruppen, K.-o.-Runde und Ergebnisse auf jedem Handy',
                                   '<b>Monitore</b>: Übersicht oder ein Tisch groß',
                                   '<b>Livestream</b> mit Einblendung von Namen und Stand']) + '</div></div>',
      'Niemand muss mehr zur Turnierleitung laufen und fragen, wann er dran ist. Das Handy zeigt alles live.', 'light')

# ---------------------------------------------------------------- Schluss
slide('links', head('Zum Mitnehmen', 'Die wichtigsten Adressen') +
      '<table class="dark-table" style="font-size:30px">'
      '<tr><th style="width:42%">Adresse</th><th>Wofür</th></tr>'
      '<tr><td>pbc.thor27.de/tafel</td><td>Zähltafel an jedem Tablet</td></tr>'
      '<tr><td>pbc.thor27.de/leitung</td><td>Turnierleitung (mit PIN)</td></tr>'
      '<tr><td>pbc.thor27.de/liga/1 … /5</td><td>Ligaspieltage, eigener Link je Mannschaft</td></tr>'
      '<tr><td>pbc.thor27.de/anmeldung</td><td>Online-Anmeldung zu Turnieren</td></tr>'
      '<tr><td>pbc.thor27.de</td><td>Ergebnisse live</td></tr>'
      '<tr><td>pbc.thor27.de/tv · /monitor</td><td>Fernseher und Monitore im Vereinsheim</td></tr>'
      '<tr><td>pbc.thor27.de/statistik</td><td>Vereinsstatistik</td></tr>'
      '</table>',
      'Ausführliche Anleitungen: das Handbuch „Anleitung PBC-App“ (14 Seiten), die Kurzanleitung für die Tafel und die Anleitung zum Einrichten der Tablets.')

order = [s[0] for s in S]
for sid, html in S:
    open(f'{P}/slides/{sid}.html', 'w').write(html)
deck = json.load(open(os.path.join(B, '..', 'deck', 'project', 'deck.json')))
deck['title'] = 'Die PBC-App: Tafel, Ligaspieltag, Turnier'
deck['order'] = order
deck['sections'] = {'s1': {'description': 'Überblick', 'start': 'cover'},
                    's2': {'description': 'Die Zähltafel, mit und ohne Internet', 'start': 'k-tafel'},
                    's3': {'description': 'Der Ligaspieltag mit Spielbericht und 14.1-Bogen', 'start': 'k-liga'},
                    's4': {'description': 'Ein simuliertes Turnier von A bis Z', 'start': 'k-turnier'}}
json.dump(deck, open(P + '/deck.json', 'w'), ensure_ascii=False)
open(P + '/deck.css', 'w').write(open(os.path.join(B, '..', 'deck', 'project', 'deck.css')).read())
print(len(order), 'Folien')
