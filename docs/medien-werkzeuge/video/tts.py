import os, subprocess, sys
sys.path.insert(0, os.path.dirname(__file__))
from scenes import S
D = os.path.dirname(__file__) + '/voice'
os.makedirs(D, exist_ok=True)
P = os.environ.get('HTTPS_PROXY', '')
for s in S:
    out = f"{D}/{s['id']}.mp3"
    if os.path.exists(out) and os.path.getsize(out) > 1000:
        continue
    for t in range(4):
        r = subprocess.run(['edge-tts', '--proxy', P, '--voice', 'de-AT-IngridNeural', '--rate=-6%',
                            '--text', s['text'], '--write-media', out], capture_output=True, text=True)
        if r.returncode == 0 and os.path.getsize(out) > 1000:
            break
        print('retry', s['id'], r.stderr[-200:])
    d = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out], capture_output=True, text=True).stdout.strip()
    print(s['id'], d, flush=True)
