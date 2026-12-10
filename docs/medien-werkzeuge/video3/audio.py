# Tonspur fürs Anleitungsvideo (ruhiger): selbst erzeugte Musik (lizenzfrei), Soundeffekte, Stimme mit Ducking.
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

# ---------------- Musik: ruhig, 96 BPM, freundlich (C–G–Am–F) ----------------
music = np.zeros(N); drums = np.zeros(N)
BPM = 96; B = 60 / BPM
DROP = .8; END = A('outro') + 2.4
CH = [[48, 52, 55, 60], [55, 59, 62], [57, 60, 64], [53, 57, 60]]
def kick():
    d = .42; tt = t_(d); f = 45 + 110 * np.exp(-tt * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(tt), .002, .16) * 1.0
def clap():
    x = bp(rng.standard_normal(int(.2 * SR)), 900, 3200); e = env(len(x), .001, .06)
    return x * e * 1.4
def hat(op=False):
    x = hp(rng.standard_normal(int((.18 if op else .05) * SR)), 7000); return x * env(len(x), .001, .07 if op else .015) * .5
K, C, H, HO = kick(), clap(), hat(), hat(True)
def level(t):
    if t < DROP or t >= END: return 0
    if t >= A('outro') + .9: return 3
    return 1
nb = int((END - DROP) / B) + 1
for k in range(nb):
    tb = DROP + k * B; L = level(tb); bar = k // 4; beat = k % 4
    if L == 0: continue
    if beat in (0, 2) or L == 3: put(drums, K, tb, .45 if L == 1 else .8)
    if L == 3 and beat in (1, 3): put(drums, C, tb, .45)
    put(drums, H, tb + B / 2, .22 if L == 1 else .4)
    chord = CH[bar % 4]
    # weicher Bass auf 1 und 3
    if beat in (0, 2):
        f = nf(chord[0] - 24); d = B * .95
        x = lp(np.sin(2 * np.pi * f * t_(d)) + .3 * saw(f, d), 300) * env(int(d * SR), .01, .4)
        put(music, x, tb, .5)
    # Glöckchen-Arpeggio (Sinus), freundlich
    for h in range(2):
        n = chord[[0, 2, 1, 2][(beat * 2 + h) % 4]] + 24; d = B * .9
        x = np.sin(2 * np.pi * nf(n) * t_(d)) * env(int(d * SR), .003, .35)
        put(music, x, tb + h * B / 2, .09 if L == 1 else .13)
nbar = int((END + 2.5) / (4 * B)) + 1
for b in range(nbar):
    tb = DROP + b * 4 * B
    chord = CH[b % 4]; d = 4 * B + .3; x = np.zeros(int(d * SR))
    for n in chord:
        for det in (-.004, .0, .005): x += saw(nf(n), d, det)
    x = lp(x, 1100) * env(len(x), .4, 9) / 9
    tt = t_(d); x *= np.minimum(1, (d - tt) / .3)
    put(music, x, tb, .45)
def riser(d, f0=300, f1=5000):
    x = rng.standard_normal(int(d * SR)); tt = t_(d); out = np.zeros_like(x); seg = int(.05 * SR)
    for i in range(0, len(x), seg):
        f = f0 * (f1 / f0) ** (i / len(x)); out[i:i + seg] = bp(x[i:i + seg + 1000], f * .7, min(f * 1.4, 20000))[:len(out[i:i + seg])]
    return out * (tt / d) ** 2 * .6
put(music, riser(.8, 400, 4000), DROP - .8, .6)
put(music, riser(1.6, 200, 3000), A('outro') - .7, .5)
fin = np.zeros(int(4 * SR))
for n in [48, 60, 64, 67, 72]:
    for det in (-.004, .004): fin += saw(nf(n), 4, det)
fin = lp(fin, 1600) * env(len(fin), .01, 1.6) / 6; put(music, fin, END, .8)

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
TAPS = json.load(open('taps.json')); TAPS['oeffnen'] = [5.6]; TAPS['turnier'] = [4.5] + TAPS['turnier']
for k, ts_ in TAPS.items():
    for s in ts_: put(fx, click(2200, .05, .9), A(k) + s - .03); put(fx, pop(800), A(k) + s, .35)
for s in TL['scenes'][1:]: put(fx, whoosh(.6), s['a'] - .3, .45)
for k in ['oeffnen', 'waehlen', 'race', 'zaehlen', 'sieg', 'turnier', 'liga', 'anmelden', 'live', 'hilfe', 'updates']: put(fx, thud(), A(k) + .15, .4)
# Tippen von Text (Tastenklicks)
for s in [9.7, 10.3, 18.05, 18.35]: put(fx, click(3200, .03, .45), A('waehlen') + s)
for a0, b0 in [(5.0, 8.0), (15.0, 16.6), (17.0, 18.6)]:
    for i in range(int((b0 - a0) / .12)): put(fx, click(3000 + rng.random() * 1500, .03, .35), A('anmelden') + a0 + i * .12 + rng.random() * .03)
put(fx, impact(.7), .8); put(fx, shimmer(), 1.4, .8)
put(fx, shimmer(), A('oeffnen') + 6.0, .6)
put(fx, shimmer(), A('race') + 13.1, .7)
for i in range(5): put(fx, pop(500 + i * 120), A('race') + 7.3 + i * .45, .35)
put(fx, thud(), A('zaehlen') + 10.6, .5); put(fx, shimmer(1.0), A('zaehlen') + 15.7, .5)
put(fx, impact(.5), A('sieg') + .8); put(fx, shimmer(2.2), A('sieg') + .9, 1.0)
put(fx, zap(1.4), A('turnier') + 4.6); put(fx, whoosh(1.0, 300, 3000), A('turnier') + 6.0, .6); put(fx, shimmer(2.0), A('turnier') + 21.7, 1.0)
put(fx, whoosh(.5, 1500, 6000), A('liga') + 5.6, .5); put(fx, shimmer(), A('liga') + 6.4, .5)
put(fx, shimmer(2.0), A('anmelden') + 20.0, .9)
put(fx, shimmer(), A('live') + 1.0, .5)
for k2, s in [(0, 3.6), (1, 12.6), (2, 17.6)]: put(fx, whoosh(.4, 800, 4000), A('hilfe') + s, .4)
put(fx, shimmer(1.0), A('hilfe') + 8.2, .6)
put(fx, shimmer(), A('updates') + 5.0, .6); put(fx, pop(600), A('updates') + 11.6, .4); put(fx, shimmer(2.2), A('updates') + 20.4, 1.0)
o = A('outro'); put(fx, whoosh(1.4, 200, 2000), o + .2, .4); put(fx, impact(.8), o + 1.0); put(fx, shimmer(), o + 3.4, .8)

# ---------------- Stimme (Datei unverändert ab Szenenbeginn + Versatz, passt zu cues.json) ----------------
voice = np.zeros(N); subs = []
CUES = json.load(open('cues.json'))
def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(float)
CL = TL['clean']
def clean(s):
    for x, y in CL: s = s.replace(x, y)
    return s
for s in TL['scenes']:
    k = s['id']; at = s['a'] + (3.0 if k == 'intro' else .8)
    put(voice, load(f'voice/{k}.mp3'), at)
    for c in CUES[k]: subs.append((at + c[0], at + c[1] + .3, clean(c[2])))
voice = lp(hp(voice, 90), 12000); voice *= .9 / np.abs(voice).max()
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
