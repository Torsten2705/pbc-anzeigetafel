# Erzeugt pro Szene zwei HTML-Ebenen: bg (wird gezoomt) und cap (Beschriftung, fest, transparent)
import os, sys, html
sys.path.insert(0, os.path.dirname(__file__))
from scenes import S
B = os.path.dirname(os.path.abspath(__file__))
IMG = os.path.abspath(B + '/../deck2-img')
F = '/home/user/pbc-anzeigetafel/server/public/assets/fonts'
OUT = B + '/html'
os.makedirs(OUT, exist_ok=True)
ff = ''
for fam, f, ws in [('Barlow', 'barlow', [400, 500, 600, 700]), ('Saira Condensed', 'saira-condensed', [500, 700, 800])]:
    for w in ws:
        ff += "@font-face{font-family:'%s';font-weight:%d;src:url(file://%s/%s-latin-%d-normal.woff2)}\n" % (fam, w, F, f, w)
CSS = ff + '''
html,body{margin:0;padding:0;width:1920px;height:1080px;overflow:hidden}
body{font-family:'Barlow',Arial,sans-serif;color:#fff}
.bg{position:absolute;inset:0;background:radial-gradient(ellipse at 30% 20%,#173a63 0%,#0F2238 45%,#071629 100%)}
.glow{position:absolute;width:900px;height:900px;border-radius:50%;background:radial-gradient(circle,rgba(21,110,186,.35),transparent 70%)}
.shot{position:absolute;border-radius:18px;box-shadow:0 30px 80px rgba(0,0,0,.55),0 0 0 2px rgba(255,255,255,.08);object-fit:contain;background:#fff}
.eb{font-family:'Saira Condensed';font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#FFB020;font-size:30px}
.t{font-family:'Saira Condensed';font-weight:800;line-height:1.02}
.cap{position:absolute;left:64px;bottom:58px;padding:22px 34px 24px;border-radius:16px;background:rgba(7,22,41,.88);
     box-shadow:0 12px 40px rgba(0,0,0,.45);border-left:8px solid #FFB020;max-width:1300px}
.cap .t{font-size:62px}
.logo{position:absolute;right:48px;top:40px;width:92px;height:92px;border-radius:50%;background:#fff;padding:6px;box-shadow:0 6px 24px rgba(0,0,0,.4)}
.chip{display:inline-block;margin:0 0 18px;padding:16px 28px;border-radius:999px;background:#156EBA;font-size:34px;font-weight:600}
.lbl{position:absolute;text-align:center;font-size:36px;font-weight:600;color:#fff;background:rgba(7,22,41,.85);padding:10px 26px;border-radius:999px;transform:translateX(-50%)}
'''


def page(body, transparent=False):
    st = 'body{background:transparent}' if transparent else ''
    return f'<!doctype html><html><head><meta charset="utf-8"><style>{CSS}{st}</style></head><body>{body}</body></html>'


def im(name):
    return f'file://{IMG}/{name}.jpg'


def fit(name, bw, bh):
    from PIL import Image
    w, h = Image.open(f'{IMG}/{name}.jpg').size
    s = min(bw / w, bh / h)
    return round(w * s), round(h * s)


LOGO = f'file://{IMG}/logo.png'
for s in S:
    k, i = s['kind'], s['id']
    bg, cap = '<div class="bg"></div>', ''
    if k == 'title':
        bg += f'''<div class="glow" style="left:510px;top:90px"></div>
        <img src="{LOGO}" style="position:absolute;left:810px;top:150px;width:300px;height:300px;border-radius:50%;background:#fff;padding:14px;box-shadow:0 20px 60px rgba(0,0,0,.5)">
        <div style="position:absolute;left:0;right:0;top:520px;text-align:center">
          <div class="eb" style="font-size:36px">{html.escape(s['eyebrow'])}</div>
          <div class="t" style="font-size:170px;margin-top:6px">{html.escape(s['title'])}</div>
          <div style="font-size:52px;font-weight:500;color:#B8C7D9;margin-top:14px">{html.escape(s['sub'])}</div></div>'''
    elif k == 'chapter':
        bg += f'''<div class="glow" style="left:-150px;top:90px"></div>
        <div style="position:absolute;left:150px;top:250px;font-family:'Saira Condensed';font-weight:800;font-size:520px;line-height:.8;color:#156EBA">{s['num']}</div>
        <div style="position:absolute;left:560px;top:380px;width:1250px">
          <div class="eb" style="font-size:38px">Teil {s['num']}</div>
          <div class="t" style="font-size:150px">{html.escape(s['title'])}</div>
          <div style="font-size:52px;color:#B8C7D9;margin-top:10px">{html.escape(s['sub'])}</div></div>'''
    elif k == 'cards':
        cards = ''.join(f'''<div style="width:500px;height:470px;border-radius:28px;background:#fff;color:#14213D;padding:48px;box-sizing:border-box;box-shadow:0 24px 60px rgba(0,0,0,.4)">
           <div style="width:110px;height:110px;border-radius:50%;background:#156EBA;color:#fff;font-family:'Saira Condensed';font-weight:800;font-size:80px;line-height:110px;text-align:center">{n}</div>
           <div class="t" style="font-size:80px;margin-top:40px">{html.escape(a)}</div>
           <div style="font-size:40px;color:#4A5568;margin-top:14px">{html.escape(b)}</div></div>''' for n, a, b in s['cards'])
        bg += f'''<div style="position:absolute;left:0;right:0;top:110px;text-align:center"><div class="eb">{s['eyebrow']}</div>
          <div class="t" style="font-size:110px">{html.escape(s['title'])}</div></div>
          <div style="position:absolute;left:150px;right:150px;top:400px;display:flex;justify-content:space-between">{cards}</div>'''
    elif k == 'shot':
        w, h = fit(s['img'], 1760, 900)
        bg += f'<img class="shot" src="{im(s["img"])}" style="left:{(1920-w)//2}px;top:{(1080-h)//2 - 20}px;width:{w}px;height:{h}px">'
    elif k == 'duo':
        imgs = s['imgs']
        boxw = 860
        x = [80, 980]
        for j, n in enumerate(imgs):
            w, h = fit(n, boxw, 680)
            top = 70 + (680-h)//2
            bg += f'<img class="shot" src="{im(n)}" style="left:{x[j] + (boxw-w)//2}px;top:{top}px;width:{w}px;height:{h}px">'
            cap += f'<div class="lbl" style="left:{x[j] + boxw//2}px;top:{top+h+22}px">{html.escape(s["labels"][j])}</div>'
    elif k == 'tall':
        w, h = fit(s['img'], 900, 1000)
        bg += f'<div class="glow" style="left:-100px;top:100px"></div><img class="shot" src="{im(s["img"])}" style="left:120px;top:{(1080-h)//2}px;width:{w}px;height:{h}px">'
        chips = ''.join(f'<div><span class="chip">✓&nbsp; {html.escape(c)}</span></div>' for c in s['chips'])
        cap += f'''<div style="position:absolute;left:1000px;top:250px;width:860px"><div class="eb">{s['eyebrow']}</div>
            <div class="t" style="font-size:96px;margin:4px 0 44px">{html.escape(s['title'])}</div>{chips}</div>'''
    if k in ('shot', 'duo'):
        cap += f'<div class="cap"><div class="eb">{html.escape(s["eyebrow"])}</div><div class="t">{html.escape(s["title"])}</div></div>'
    if k in ('shot', 'duo', 'tall'):
        cap += f'<img class="logo" src="{LOGO}">'
    open(f'{OUT}/bg_{i}.html', 'w').write(page(bg))
    if cap:
        open(f'{OUT}/cap_{i}.html', 'w').write(page(cap, True))
print(len(S))
