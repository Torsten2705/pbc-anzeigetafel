import os, sys, json, subprocess
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(__file__))
from scenes import S
B = os.path.dirname(os.path.abspath(__file__))
plan = {p['id']: p for p in json.load(open(B + '/plan.json'))}
FPS = 30
os.makedirs(B + '/clips', exist_ok=True)


def clip(s):
    p = plan[s['id']]
    i = s['id']; d = p['dur']; n = round(d * FPS)
    Z = 1.12 if s['kind'] == 'shot' else 1.05
    fx, fy = s.get('focus', (.5, .5))
    if s['kind'] == 'tall':
        fx, fy = .25, .5
    ease = f"(0.5-0.5*cos(PI*on/{n}))"
    zp = (f"zoompan=z='1+{Z-1}*{ease}':x='(iw-iw/zoom)*{fx}':y='(ih-ih/zoom)*{fy}'"
          f":d={n}:s=1920x1080:fps={FPS}")
    out = f'{B}/clips/{i}.mp4'
    cap = f'{B}/png/cap_{i}.png'
    fade = f"fade=t=in:st=0:d=0.4,fade=t=out:st={d-0.4:.3f}:d=0.4"
    if os.path.exists(cap):
        fc = (f"[0:v]{zp},setsar=1[b];[1:v]format=rgba,fade=t=in:st=0.5:d=0.5:alpha=1[c];"
              f"[b][c]overlay=0:0:shortest=0,trim=duration={n/FPS:.3f},{fade},format=yuv420p[v]")
        inp = ['-loop', '1', '-framerate', str(FPS), '-t', f'{d:.3f}', '-i', f'{B}/png/bg_{i}.png',
               '-loop', '1', '-framerate', str(FPS), '-t', f'{d:.3f}', '-i', cap]
    else:
        fc = f"[0:v]{zp},setsar=1,trim=duration={n/FPS:.3f},{fade},format=yuv420p[v]"
        inp = ['-loop', '1', '-framerate', '1', '-t', '1', '-i', f'{B}/png/bg_{i}.png']
    if os.path.exists(cap):
        # zoompan erzeugt pro Eingabebild d Bilder -> nur ein Eingabebild verwenden
        fc = fc.replace('[0:v]', '[0:v]trim=end_frame=1,')
    cmd = ['ffmpeg', '-y', '-v', 'error'] + inp + ['-filter_complex', fc, '-map', '[v]', '-frames:v', str(n),
           '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-r', str(FPS), out]
    r = subprocess.run(cmd, capture_output=True, text=True)
    print(i, 'ok' if r.returncode == 0 else r.stderr[-400:], flush=True)


only = sys.argv[1:]
with ThreadPoolExecutor(2) as ex:
    list(ex.map(clip, [s for s in S if not only or s['id'] in only]))
if not only:
    open(B + '/clips/list.txt', 'w').write(''.join(f"file '{s['id']}.mp4'\n" for s in S))
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', B + '/clips/list.txt',
                    '-i', B + '/mix.wav', '-i', B + '/untertitel.srt',
                    '-map', '0:v', '-map', '1:a', '-map', '2:s', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k',
                    '-c:s', 'mov_text', '-metadata:s:s:0', 'language=ger', '-metadata', 'title=Die PBC-App',
                    '-movflags', '+faststart', '-shortest', B + '/PBC-App-Werbevideo.mp4'], check=True)
    print('fertig')
