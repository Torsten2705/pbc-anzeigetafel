# Tonspur fürs Werbevideo: selbst erzeugte Musik (lizenzfrei), Soundeffekte, Stimme mit Ducking.
# Aufruf: python3 audio.py  -> mix.wav, untertitel.srt   (liest timeline.json)
import json, subprocess, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000
TL = json.load(open('timeline.json'))   # {T, scenes:[{id,a,b}], voice:{id:[start, datei, text]}}
T = TL['T']; N = int((T + 1) * SR)
rng = np.random.default_rng(3)
t_ = lambda d: np.arange(int(d * SR)) / SR
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def put(buf, x, at, g=1.0):
    i = int(at * SR)
    if i < 0: x = x[-i:]; i = 0
    n = min(len(x), len(buf) - i)
    if n > 0: buf[i:i + n] += g * x[:n]
def env(n, a, r):  # Anschlag/Abklingen in Sekunden
    e = np.ones(n); na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na)
    return e * np.exp(-np.arange(n) / SR / r)
def saw(f, d, det=0.0):
    tt = t_(d); return 2 * ((tt * f * (1 + det)) % 1) - 1
nf = lambda n: 440 * 2 ** ((n - 69) / 12)
SC = {s['id']: s for s in TL['scenes']}
A = lambda i: SC[i]['a']

# ---------------- Musik ----------------
music = np.zeros(N); drums = np.zeros(N)
BPM = 124; B = 60 / BPM
DROP = 4.6                                  # Logo knallt rein: hier startet der Beat
END = A('outro') + 5.6                      # Schlussakkord
CH = [[57, 60, 64], [53, 57, 60], [48, 52, 55, 60], [55, 59, 62]]   # Am F C G
def kick():
    d = .42; tt = t_(d); f = 45 + 110 * np.exp(-tt * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(tt), .002, .16) * 1.0
def clap():
    x = bp(rng.standard_normal(int(.2 * SR)), 900, 3200); e = env(len(x), .001, .06)
    return x * e * 1.4
def hat(op=False):
    x = hp(rng.standard_normal(int((.18 if op else .05) * SR)), 7000); return x * env(len(x), .001, .07 if op else .015) * .5
K, C, H, HO = kick(), clap(), hat(), hat(True)
# Abschnitte: Intensität 0..3
def level(t):
    if t < DROP: return 0
    if t < A('hook'): return 3
    if t < A('tafel'): return 1           # Aufhänger: nur Pad + leiser Kick
    if t >= A('outro') + 1.2 and t < END: return 3
    if t >= END: return 0
    return 2
nb = int((END - DROP) / B) + 1
for k in range(nb):
    tb = DROP + k * B; L = level(tb); bar = k // 4; beat = k % 4
    if L == 0: continue
    if L >= 1: put(drums, K, tb, .9 if L > 1 else .55)
    if L >= 2 and beat in (1, 3): put(drums, C, tb, .55)
    if L >= 2:
        put(drums, H, tb + B / 2, .5); put(drums, H, tb + B / 4, .18); put(drums, H, tb + 3 * B / 4, .18)
        if beat == 3: put(drums, HO, tb + B / 2, .35)
    chord = CH[bar % 4]
    # Bass: Achtel, Grundton, Oktave auf der Zwei
    if L >= 2:
        for h in range(2):
            f = nf(chord[0] - 24 + (12 if h == 1 else 0)); d = B / 2 * .9
            x = lp(saw(f, d) + .5 * saw(f, d, .01), 380) * env(int(d * SR), .004, .18)
            put(music, x, tb + h * B / 2, .55)
    # Arpeggio in den vollen Teilen
    if L >= 3 or (L == 2 and bar % 2 == 1):
        for h in range(4):
            n = chord[[0, 1, 2, 1][h]] + 12 + (12 if h == 2 else 0); d = B / 4
            x = lp(np.sign(np.sin(2 * np.pi * nf(n) * t_(d))) * .5 + saw(nf(n), d) * .5, 3200) * env(int(d * SR), .002, .07)
            put(music, x, tb + h * B / 4, .16 if L == 3 else .1)
# Pad: je Takt ein Akkord, weich
nbar = int((END + 2.5) / (4 * B)) + 1
for b in range(nbar):
    tb = b * 4 * B + (DROP % (4 * B)) - 4 * B
    if tb + 4 * B < 0: continue
    chord = CH[b % 4]; d = 4 * B + .3; x = np.zeros(int(d * SR))
    for n in chord:
        for det in (-.004, .0, .005): x += saw(nf(n), d, det)
    x = lp(x, 1400 if tb > DROP else 700) * env(len(x), .25, 9) / 9
    tt = t_(d); x *= np.minimum(1, (d - tt) / .3)
    g = .5 if tb >= DROP else .28 * min(1, max(0, (tb + 2) / 3))
    if tb >= END: g = .5
    put(music, x, tb, g)
# Drone im Intro + Riser vor dem Drop
dr = lp(saw(nf(33), DROP + .2) + saw(nf(45), DROP + .2, .003), 220) * .35
dr *= np.linspace(0, 1, len(dr)) ** .7; put(music, dr, 0)
def riser(d, f0=300, f1=5000):
    x = rng.standard_normal(int(d * SR)); tt = t_(d); out = np.zeros_like(x); seg = int(.05 * SR)
    for i in range(0, len(x), seg):
        f = f0 * (f1 / f0) ** (i / len(x)); out[i:i + seg] = bp(x[i:i + seg + 1000], f * .7, min(f * 1.4, 20000))[:len(out[i:i + seg])]
    return out * (tt / d) ** 2 * .6
put(music, riser(1.6), 3.0, .9)
put(music, riser(2.2, 200, 3000), A('outro') - 1.0, .7)
# Schlussakkord mit langem Nachhall
fin = np.zeros(int(4 * SR))
for n in [45, 57, 60, 64, 69]:
    for det in (-.004, .004): fin += saw(nf(n), 4, det)
fin = lp(fin, 1600) * env(len(fin), .01, 1.6) / 6; put(music, fin, END, .9)

# ---------------- Soundeffekte ----------------
fx = np.zeros(N)
def whoosh(d=.6, lo=400, hi=4000):
    x = rng.standard_normal(int(d * SR)); tt = t_(d); out = np.zeros_like(x); seg = int(.02 * SR)
    for i in range(0, len(x), seg):
        p = i / len(x); f = lo * (hi / lo) ** (np.sin(np.pi * p)); out[i:i + seg] = bp(x[i:i + seg + 600], f * .6, min(f * 1.6, 20000))[:len(out[i:i + seg])]
    return out * np.sin(np.pi * tt / d) ** 2 * .7
def impact(big=1.0):
    d = 2.2; tt = t_(d); sub = np.sin(2 * np.pi * np.cumsum(30 + 70 * np.exp(-tt * 9)) / SR) * env(len(tt), .002, .7)
    cr = hp(rng.standard_normal(len(tt)), 3000) * env(len(tt), .001, .5) * .35
    return (sub * 1.1 + cr) * big
def click(f=2400, d=.06, g=1.0):
    tt = t_(d); return (np.sin(2 * np.pi * f * tt) * .6 + bp(rng.standard_normal(len(tt)), f * .5, f * 2) * .6) * env(len(tt), .0005, .012) * g
def balls():  # Anstoß: viele Kugeln klacken
    x = np.zeros(int(1.6 * SR))
    put(x, click(3200, .08, 2.2), 0)
    for i in range(22):
        put(x, click(1800 + rng.random() * 2600, .05, .9 * np.exp(-i / 9)), .02 + rng.random() ** 1.6 * 1.3)
    return x
def zap(d=1.7):
    tt = t_(d); f = 300 * (2400 / 300) ** (tt / d)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * .4 + lp(rng.standard_normal(len(tt)), 2000) * .1) * np.sin(np.pi * tt / d) ** .5 * .5
def pop(f=900): tt = t_(.12); return np.sin(2 * np.pi * np.cumsum(f + 900 * tt / .12) / SR) * env(len(tt), .001, .04) * .6
def shimmer(d=1.6):
    x = np.zeros(int(d * SR))
    for i, n in enumerate([84, 88, 91, 96, 100]):
        put(x, np.sin(2 * np.pi * nf(n) * t_(d - i * .08)) * env(int((d - i * .08) * SR), .01, .5) * .12, i * .08)
    return x
def thud(): tt = t_(.3); return np.sin(2 * np.pi * np.cumsum(60 + 120 * np.exp(-tt * 30)) / SR) * env(len(tt), .001, .09)
def printer(d=3.5):
    tt = t_(d); m = (np.sin(2 * np.pi * 34 * tt) > 0).astype(float)
    return bp(rng.standard_normal(len(tt)), 300, 2200) * (.15 + .1 * m) * np.minimum(1, np.minimum(tt / .1, (d - tt) / .2))
a = 0
# Intro
put(fx, whoosh(1.7, 200, 2500), .35, .8); put(fx, balls(), 2.0, .9); put(fx, impact(.6), 2.0)
put(fx, impact(1.0), 4.6); put(fx, shimmer(), 5.8, 1.0)
# Aufhänger (Zeiten aus der Zeitleiste)
h = A('hook')
for s in TL.get('hookWords', []): put(fx, thud(), h + s, .55)
put(fx, impact(.7), h + TL.get('hookNiemand', 6.7)); put(fx, whoosh(.8), h + TL.get('hookNiemand', 6.7) + .4, .6)
# Schnitte: Wusch
for s in TL['scenes'][1:]: put(fx, whoosh(.6), s['a'] - .3, .55)
# Tafel: Tipps und Zahlen
ta = A('tafel')
for s in [3, 4.6, 6.2, 7.8, 3.8, 6, 8.2]: put(fx, click(2000, .05, .7), ta + s - .05); put(fx, pop(700), ta + s, .4)
for i in range(6): put(fx, click(1500, .04, .5), ta + 1.3 + i * .18)
# Wechsel
w = A('wechsel'); put(fx, click(2600, .06, 1.2), w + 2.5); put(fx, zap(), w + 2.9); put(fx, whoosh(1.0, 300, 3000), w + 4.6, .7); put(fx, impact(.6), w + 5.3); put(fx, shimmer(), w + 5.6, .7)
# Turnier
tu = A('turnier')
for i in range(8): put(fx, pop(500 + i * 60), tu + 1.6 + i * .12, .35)
for i in range(4): put(fx, pop(800), tu + 5 + i * .3, .35)
put(fx, impact(.9), tu + 11); put(fx, shimmer(2.2), tu + 11.1, 1.2)
# Liga
li = A('liga')
for i in range(4): put(fx, whoosh(.35, 1500, 6000), li + .8 + i * .25, .5)
put(fx, printer(), li + 5)
# Live, Statistik, Schluss
put(fx, shimmer(), A('live') + 1.0, .6)
for i in range(5): put(fx, pop(400 + i * 120), A('stat') + .6 + i * .2, .3)
o = A('outro'); put(fx, whoosh(1.4, 200, 2000), o + .2, .5); put(fx, impact(1.1), o + 1.3); put(fx, shimmer(), o + 3.3, .9)

# ---------------- Stimme ----------------
voice = np.zeros(N); subs = []
def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(float)
for k, (st, f, text) in TL['voice'].items():
    v = load(f); nz = np.where(np.abs(v) > .01)[0]; v = v[max(nz[0] - 600, 0):nz[-1] + 2400]
    at = A(k) + st; put(voice, v, at); subs.append((at, at + len(v) / SR, text))
voice = lp(hp(voice, 90), 12000); voice *= .9 / np.abs(voice).max()
# Ducking: Musik leiser, solange gesprochen wird
e = np.abs(voice); e = np.convolve(e, np.ones(int(.25 * SR)) / int(.25 * SR), 'same'); act = np.clip(e / .03, 0, 1)
act = np.convolve(act, np.ones(int(.3 * SR)) / int(.3 * SR), 'same')
duck = 1 - .72 * act

# Nachhall für Musik und Effekte
ir = rng.standard_normal(int(1.8 * SR)) * np.exp(-np.arange(int(1.8 * SR)) / SR / .45); ir = lp(ir, 5000); ir /= np.sqrt((ir ** 2).sum())   # Nachhall mit Energie 1, Anteil über wet
def verb(x, wet): return x + wet * fftconvolve(x, ir)[:len(x)]
bus = verb(music, .35) * .55 + drums * .62
bus *= duck * .62
fxb = verb(fx, .25) * .6
mix = bus + fxb * .8 + voice * 1.4
# Ausblenden am Ende
fade = np.ones(N); i0 = int((T - 1.2) * SR); fade[i0:] = np.linspace(1, 0, N - i0) ** 2; mix *= fade
mix = mix[:int(T * SR)]
# weicher Limiter
mix = np.tanh(mix * 1.1) / np.tanh(1.1); mix *= .93 / np.abs(mix).max()
st = np.stack([mix, mix], 1)
# leichte Stereobreite für Musik
st[:, 0] += .08 * np.roll(bus[:len(mix)], 240); st[:, 1] -= .08 * np.roll(bus[:len(mix)], 240)
st *= .95 / np.abs(st).max()
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', 'mix.wav'], input=st.astype(np.float32).tobytes())
def ts(x): return f"{int(x // 3600):02}:{int(x % 3600 // 60):02}:{int(x % 60):02},{int(x * 1000 % 1000):03}"
open('untertitel.srt', 'w').write('\n'.join(f"{i + 1}\n{ts(a)} --> {ts(b)}\n{t}\n" for i, (a, b, t) in enumerate(subs)))
print('fertig', round(len(mix) / SR, 2), 's')
