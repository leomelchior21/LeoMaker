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
  'modbox': 'MODBOX/public/brand/modbox-logo-white.png',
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
