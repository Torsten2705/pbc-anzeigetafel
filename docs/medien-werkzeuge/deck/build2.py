import json
BASE = '/tmp/claude-0/-home-user/872375da-6c5f-5794-804e-1d9b9aab2910/scratchpad'
D = BASE + '/deck2/project'
IMG = BASE + '/deck2-img'
F = '/home/user/pbc-anzeigetafel/server/public/assets/fonts'
order = json.load(open(D + '/deck.json'))['order']
css = open(D + '/deck.css').read()
ff = ''
for fam, f, ws in [('Barlow', 'barlow', [400, 500, 600, 700]), ('Saira Condensed', 'saira-condensed', [500, 700, 800])]:
    for w in ws:
        ff += "@font-face{font-family:'%s';font-weight:%d;src:url(file://%s/%s-latin-%d-normal.woff2)}\n" % (fam, w, F, f, w)
extra = '''
@page{size:1920px 1080px;margin:0}
html,body{margin:0;padding:0}
section{width:1920px;height:1080px;position:relative;overflow:hidden;break-after:page}
.rise{animation:none!important}
x-shape{display:block}
.arrow{clip-path:polygon(0 30%,60% 30%,60% 0,100% 50%,60% 100%,60% 70%,0 70%)}
table{border-collapse:collapse;width:100%}
th{text-align:left;font-weight:700;padding:14px 20px;border-bottom:3px solid currentColor}
td{padding:14px 20px;border-bottom:1px solid rgba(127,140,160,.45)}
aside{display:none}
'''
slides = ''
for sid in order:
    h = open(f'{D}/slides/{sid}.html').read()
    h = h.replace('src="@', 'src="file://' + IMG + '/')
    slides += h + '\n'
open(BASE + '/pdf/deck2.html', 'w').write(
    f'<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Die PBC-App</title><style>{ff}{css}{extra}</style></head><body>{slides}</body></html>')
print(len(order), 'Folien')
