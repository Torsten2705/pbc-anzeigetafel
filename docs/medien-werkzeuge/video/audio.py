# Zeitplan, Sprachspur, selbst erzeugte Hintergrundmusik (lizenzfrei), Ducking, Untertitel
import os, sys, json, subprocess, re
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from scenes import S
B = os.path.dirname(os.path.abspath(__file__))
SR = 48000
LEAD, TAIL = 0.7, 0.9


def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).copy()


voices, plan, t = {}, [], 0.0
for s in S:
    v = load(f"{B}/voice/{s['id']}.mp3")
    # Stille am Anfang/Ende abschneiden
    nz = np.where(np.abs(v) > 0.01)[0]
    v = v[max(nz[0] - 800, 0): nz[-1] + 2400]
    voices[s['id']] = v
    lead = LEAD + (1.6 if s['id'] == 'intro' else 0)
    tail = TAIL + (3.5 if s['id'] == 'outro' else 0) + (0.4 if s['kind'] == 'chapter' else 0)
    d = lead + len(v) / SR + tail
    plan.append(dict(id=s['id'], start=round(t, 3), dur=round(d, 3), vstart=round(t + lead, 3), vlen=len(v) / SR))
    t += d
T = t
json.dump(plan, open(B + '/plan.json', 'w'), indent=1)
N = int(T * SR) + SR

voice = np.zeros(N, np.float32)
for p in plan:
    v = voices[p['id']]
    i = int(p['vstart'] * SR)
    voice[i:i + len(v)] += v
voice *= 0.89 / max(1e-6, np.abs(voice).max())

# ---------- Musik: warme Pads, weiche Glockentöne, leiser Bass, 64 BPM, F-Dur
rng = np.random.default_rng(7)
tt = np.arange(N) / SR
bar = 60 / 64 * 4  # Sekunden pro Takt
prog = [  # Akkorde als MIDI-Noten
    [53, 57, 60, 65], [50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64],
    [53, 57, 60, 65], [45, 52, 57, 60], [46, 53, 58, 62], [48, 55, 58, 64]]
f = lambda m: 440 * 2 ** ((m - 69) / 12)
L = np.zeros(N); R = np.zeros(N)
nb = int(T / bar) + 2
for b in range(nb):
    ch = prog[b % len(prog)]
    a0 = int(b * bar * SR); n = int((bar + 1.5) * SR)
    seg = np.arange(n) / SR
    env = np.minimum(1, seg / 1.2) * np.minimum(1, np.maximum(0, (bar + 1.5 - seg) / 1.5))
    for k, m in enumerate(ch):
        for det, pan in ((-0.12, 0.3), (0.12, 0.7)):
            fr = f(m + 12) * 2 ** (det / 12)
            w = (np.sin(2 * np.pi * fr * seg + rng.uniform(0, 6)) + 0.18 * np.sin(4 * np.pi * fr * seg)) * env * 0.035
            e = min(a0 + n, N) - a0
            if e <= 0: continue
            L[a0:a0 + e] += w[:e] * (1 - pan); R[a0:a0 + e] += w[:e] * pan
    # Bass
    fr = f(ch[0] - 12)
    w = np.sin(2 * np.pi * fr * seg) * env * 0.06
    e = min(a0 + n, N) - a0
    if e > 0:
        L[a0:a0 + e] += w[:e]; R[a0:a0 + e] += w[:e]
    # Glockentöne (Arpeggio, Achtel mit Pausen)
    pat = [0, 2, 1, 3, None, 2, 1, None]
    for j, q in enumerate(pat):
        if q is None or (b % 4 == 3 and j > 4): continue
        st = a0 + int(j * bar / 8 * SR); ln = int(1.8 * SR)
        sg = np.arange(ln) / SR
        fr = f(ch[q] + 24)
        w = (np.sin(2 * np.pi * fr * sg) + 0.25 * np.sin(2 * np.pi * 2.01 * fr * sg) * np.exp(-sg * 6)) * np.exp(-sg * 2.6) * np.minimum(1, sg / 0.004) * 0.05
        e = min(st + ln, N) - st
        if e <= 0: continue
        pan = 0.35 + 0.3 * ((j % 3) / 2)
        L[st:st + e] += w[:e] * (1 - pan); R[st:st + e] += w[:e] * pan
# weicher Hall (Faltung mit abklingendem Rauschen)
def reverb(x, seed):
    r = np.random.default_rng(seed); ir = r.standard_normal(int(2.2 * SR)) * np.exp(-np.arange(int(2.2 * SR)) / SR * 2.8)
    ir /= np.sqrt((ir ** 2).sum())
    n = 1 << int(np.ceil(np.log2(len(x) + len(ir))))
    y = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)[:len(x)]
    return 0.7 * x + 0.5 * y
L, R = reverb(L, 1), reverb(R, 2)
# sanfter Tiefpass
def lp(x, a=0.25):
    from scipy.signal import lfilter
    return lfilter([a], [1, a - 1], x)
try:
    L, R = lp(L), lp(R)
except ImportError:
    pass
mus = np.stack([L, R], 1)
mus /= np.abs(mus).max()
# Ducking: unter der Stimme leise (-> 0.13), sonst 0.32
act = np.zeros(N)
for p in plan:
    a = int((p['vstart'] - 0.25) * SR); e = int((p['vstart'] + p['vlen'] + 0.15) * SR)
    act[max(a, 0):e] = 1
k = int(0.45 * SR); ker = np.hanning(k); ker /= ker.sum()
act = np.convolve(act, ker, 'same')
gain = 0.32 - 0.19 * act
# Ein-/Ausblenden
gain *= np.minimum(1, tt / 2.5) * np.clip((T - tt) / 4.0, 0, 1)
mus *= gain[:, None]
mix = mus + voice[:, None]
mix = mix[:int(T * SR)]
mix /= max(1.0, np.abs(mix).max() / 0.97)
open(B + '/mix.f32', 'wb').write(mix.astype(np.float32).tobytes())
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', B + '/mix.f32', B + '/mix.wav'], check=True)
os.remove(B + '/mix.f32')

# ---------- Untertitel (SRT), Sätze proportional zur Länge verteilt
def ts(x):
    h = int(x // 3600); m = int(x % 3600 // 60); s = x % 60
    return f'{h:02d}:{m:02d}:{s:06.3f}'.replace('.', ',')
srt, n = [], 1
for s, p in zip(S, plan):
    parts = [x.strip() for x in re.split(r'(?<=[.!?])\s+', s['text']) if x.strip()]
    tot = sum(len(x) for x in parts); c = p['vstart']
    for x in parts:
        d = p['vlen'] * len(x) / tot
        srt.append(f'{n}\n{ts(c)} --> {ts(c + d - 0.05)}\n{x}\n'); n += 1; c += d
open(B + '/untertitel.srt', 'w').write('\n'.join(srt))
print('Länge', round(T, 1), 's')
