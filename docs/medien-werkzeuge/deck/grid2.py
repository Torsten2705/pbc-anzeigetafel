from PIL import Image
import glob
B = '/tmp/claude-0/-home-user/872375da-6c5f-5794-804e-1d9b9aab2910/scratchpad/pdf/'
fs = sorted(glob.glob(B + 'd2-*.png'))
for g in range(0, len(fs), 8):
    W = Image.new('RGB', (1600, 1800), 'white')
    for i, f in enumerate(fs[g:g + 8]):
        im = Image.open(f); im.thumbnail((800, 450)); W.paste(im, ((i % 2) * 800, (i // 2) * 450))
    W.save(B + f'g2-{g // 8}.png')
print(len(fs))
