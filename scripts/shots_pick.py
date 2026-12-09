# Turns the raw captures from scripts/shots.mjs into each project's gallery:
# drops blank frames and near-duplicates, resizes, adds the image sources that
# aren't web apps (MakerPress paper previews, ORIXAS concept art), makes a cover
# where none exists and writes src/content/shots.json.
# Usage: python scripts/shots_pick.py
import json, os, glob, shutil, sys
from PIL import Image, ImageStat, ImageChops, ImageDraw, ImageFont

ROOT = 'public/projects'
CODE = os.path.abspath('..')
MAX_SHOTS = 12
manifest = {}

def sig(im):
    return im.convert('L').resize((64, 40), Image.BILINEAR)

def dist(a, b):
    return ImageStat.Stat(ImageChops.difference(a, b)).mean[0]

def threshold(a, b):
    # dark interfaces change little in absolute terms, so the threshold follows the brightness
    bright = (ImageStat.Stat(a).mean[0] + ImageStat.Stat(b).mean[0]) / 2
    return max(2.2, 7.5 * min(1.0, bright / 110))

def save_shot(im, dst, paper=False):
    im = im.convert('RGB')
    im.thumbnail((760, 1130) if paper else (1600, 1000), Image.LANCZOS)
    im.save(dst, 'JPEG', quality=82, optimize=True, progressive=True)

def pick(slug, files, paper=False):
    """Desktop screens only. Keeps the most varied frames (greedy farthest-first from the landing view), in capture order."""
    out = os.path.join(ROOT, slug, 'shots')
    cands = []
    for f in files:
        im = Image.open(f)
        if not paper and im.height > im.width: continue        # desktop only
        if ImageStat.Stat(im.convert('L')).stddev[0] < 7: continue  # blank / loading screen
        cands.append((f, sig(im)))
    chosen = [0] if cands else []
    while cands and len(chosen) < MAX_SHOTS:
        best, bd = None, -1
        for k, (_, s) in enumerate(cands):
            if k in chosen: continue
            d = min(dist(s, cands[c][1]) / threshold(s, cands[c][1]) for c in chosen)
            if d > bd: best, bd = k, d
        if best is None or bd < 1: break
        chosen.append(best)
    if not chosen: return []
    shutil.rmtree(out, ignore_errors=True); os.makedirs(out, exist_ok=True)
    kept = []
    for k in sorted(chosen):
        name = f'{len(kept):02d}{"-paper" if paper else ""}.jpg'
        save_shot(Image.open(cands[k][0]), os.path.join(out, name), paper)
        kept.append(f'/projects/{slug}/shots/{name}')
    manifest[slug] = kept
    return kept

# web apps captured by shots.mjs
prev = json.load(open('src/content/shots.json', encoding='utf-8')) if os.path.exists('src/content/shots.json') else {}
only = sys.argv[1:]
for raw in sorted(glob.glob(os.path.join('.shots-raw', '*'))):
    slug = os.path.basename(raw)
    if only and slug not in only: continue
    files = sorted(f for f in glob.glob(os.path.join(raw, '*.jpg')) if '-phone' not in f)
    kept = pick(slug, files)
    print(slug, len(kept))
# projects not re-picked this run keep their gallery
for k, v in prev.items():
    if k not in manifest and (not only or k not in only):
        v = [x for x in v if '-phone' not in x]   # desktop only
        if v: manifest[k] = v

# MakerPress: the paper activities it prints
mp = sorted(glob.glob(os.path.join(CODE, 'MAKERPASS/docs/previews/*.png')))
if mp and (not only or 'makerpress' in only): print('makerpress', len(pick('makerpress', mp, paper=True)))
# ORIXAS: the game's own concept art (level designs and the character line-up)
ox = sorted(glob.glob(os.path.join(CODE, 'ORIXAS/design-reference/*-leveldesign.png'))) + glob.glob(os.path.join(CODE, 'ORIXAS/design-reference/characters-shot.png'))
if ox and (not only or 'orixas' in only): print('orixas', len(pick('orixas', ox)))

# covers: keep existing ones; otherwise the first shot, otherwise a typographic card
def card(slug, title, sub, accent, dst):
    W, H = 1440, 900
    im = Image.new('RGB', (W, H), (14, 14, 14)); d = ImageDraw.Draw(im)
    for i in range(0, W, 48): d.line([(i, 0), (i, H)], fill=(24, 24, 24))
    for j in range(0, H, 48): d.line([(0, j), (W, j)], fill=(24, 24, 24))
    d.rectangle([0, H - 14, W, H], fill=accent)
    try:
        big = ImageFont.truetype('arialbd.ttf', 150); small = ImageFont.truetype('arialbd.ttf', 30)
    except OSError:
        big = small = ImageFont.load_default()
    d.text((90, H - 330), title, font=big, fill=(236, 236, 232))
    d.text((96, H - 130), sub.upper(), font=small, fill=accent)
    im.save(dst, 'JPEG', quality=86)

mp_cover = os.path.join(ROOT, 'makerpress', 'cover.jpg')
if mp and (not os.path.exists(mp_cover) or os.path.getsize(mp_cover) < 60000):
    W, H = 1440, 900
    im = Image.new('RGB', (W, H), (20, 18, 16))
    picks = [Image.open(f).convert('RGB') for f in mp[:3]]
    for i, p in enumerate(picks):
        p.thumbnail((380, 760), Image.LANCZOS)
        x = 160 + i * 400 + (380 - p.width) // 2; y = (H - p.height) // 2 + (i % 2) * 30
        sh = Image.new('RGB', (p.width + 24, p.height + 24), (8, 8, 8)); im.paste(sh, (x - 6, y + 10))
        im.paste(p, (x, y))
    im.save(mp_cover, 'JPEG', quality=86)
    print('cover collage makerpress')

projects_ts = open('src/content/projects.ts', encoding='utf-8').read()
import re
for m in re.finditer(r"slug: '([\w-]+)', title: '([^']+)'.*?accent: '(#[0-9a-fA-F]{6})'", projects_ts, re.S):
    slug, title, accent = m.group(1), m.group(2), m.group(3)
    cover = os.path.join(ROOT, slug, 'cover.jpg')
    if os.path.exists(cover): continue
    os.makedirs(os.path.join(ROOT, slug), exist_ok=True)
    first = next((s for s in manifest.get(slug, []) if '-phone' not in s), None)
    if first:
        Image.open('public' + first).convert('RGB').save(cover, 'JPEG', quality=84)
        print('cover from shot', slug)
    else:
        rgb = tuple(int(accent[i:i + 2], 16) for i in (1, 3, 5))
        card(slug, title, 'Leo Maker · ' + slug, rgb, cover)
        print('cover card', slug)

json.dump(manifest, open('src/content/shots.json', 'w', encoding='utf-8'), indent=1)
print('manifest', len(manifest))
