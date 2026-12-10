# Copies each project's own logo into public/projects/<slug>/logo.(png|svg), trimmed and resized.
# Logos drawn by the apps themselves (CSS/canvas) are captured by scripts/logo-capture.mjs into .logos-raw/<slug>.png.
# Usage: python scripts/logos.py
import os, shutil, glob
from PIL import Image
CODE = os.path.abspath('..')
FILES = {
  'jamboo': 'JamBoo/Jamboo-logo-png.png',
  'ardudeck': 'ARDUDECK-CONSOLE/apps/ui/src/assets/ardudeck-wordmark.png',
  'output-league': 'OUTPUT-LEAGUE/public/assets/logo.png',
  'modbox': 'MODBOX/public/brand/header-logo.png',  # the pixel logo MODBOX uses today (its header)
  'hexcity': 'HexCity-Qwen/public/hexcity-logo-white.svg',
}
def png(src, dst):
  im = Image.open(src).convert('RGBA')
  im = im.crop(im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox())
  im.thumbnail((900, 320), Image.LANCZOS)
  im.save(dst, 'PNG', optimize=True)
  print(os.path.basename(os.path.dirname(dst)), im.size)
for slug, rel in FILES.items():
  src = os.path.join(CODE, rel); d = os.path.join('public/projects', slug)
  for old in glob.glob(os.path.join(d, 'logo.*')): os.remove(old)
  if rel.endswith('.svg'): shutil.copy(src, os.path.join(d, 'logo.svg')); print(slug, 'svg')
  else: png(src, os.path.join(d, 'logo.png'))
for cap in glob.glob('.logos-raw/*.png'):
  slug = os.path.splitext(os.path.basename(cap))[0]
  if slug in FILES: continue
  png(cap, os.path.join('public/projects', slug, 'logo.png'))
# manifest read by src/content/projects.ts
import json
found = {}
for f in sorted(glob.glob('public/projects/*/logo.*')):
  f = f.replace(os.sep, '/')
  found[f.split('/')[2]] = '/' + f.split('public/', 1)[1]
json.dump(found, open('src/content/logos.json', 'w', encoding='utf-8'), indent=1)
print('logos', len(found))

# palette of each logo (its most frequent vivid colours), for the popup's top gradient: src/content/logoPalette.json
import colorsys
pal = {}
for slug, url in found.items():
  if not url.endswith('.png'): continue
  im = Image.open('public' + url).convert('RGBA'); im.thumbnail((160, 160))
  buckets = {}
  for r, g, b, a in im.getdata():
    if a < 200: continue
    h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
    if s < 0.35 or v < 0.3: continue
    k = int(h * 14) % 14
    n, sr, sg, sb = buckets.get(k, (0, 0, 0, 0))
    buckets[k] = (n + 1, sr + r, sg + g, sb + b)
  top = sorted(buckets.values(), reverse=True)
  total = sum(t[0] for t in top) or 1
  cols = ['#%02x%02x%02x' % (int(sr / n), int(sg / n), int(sb / n)) for n, sr, sg, sb in top if n / total > 0.04][:3]
  if cols: pal[slug] = cols
json.dump(pal, open('src/content/logoPalette.json', 'w', encoding='utf-8'), indent=1)
print('palettes', pal)
