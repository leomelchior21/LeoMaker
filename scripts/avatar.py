# Builds the pixel portrait for the locker poster (public/img/leo-avatar.png) from
# reference/photo-original.png, aiming for a "3D render turned into pixels" look:
# the photo is smoothed (skin and shirt simplified), given volume (a soft key light,
# rounded shading toward the silhouette and a lilac rim light), then reduced to a
# pixel grid with a k-means palette and outlined.
# Needs: pip install opencv-python-headless
# Usage: python scripts/avatar.py [out.png] [N] [colours]
import sys
import numpy as np
import cv2

out_path = sys.argv[1] if len(sys.argv) > 1 else 'public/img/leo-avatar.png'
N = int(sys.argv[2]) if len(sys.argv) > 2 else 112
K = int(sys.argv[3]) if len(sys.argv) > 3 else 30
CX, CY, CS = 40, -30, 330          # crop in photo pixels (negative y = headroom)
PAD = 40

img = cv2.resize(cv2.imread('reference/photo-original.png'), (400, 400), interpolation=cv2.INTER_AREA)
person = np.array([(180,12),(212,16),(234,38),(243,70),(256,95),(253,126),(244,146),(243,168),(268,190),(330,212),(372,240),(395,280),(400,400),(44,400),(46,330),(52,270),(68,228),(110,205),(150,190),(160,180),(148,160),(133,140),(126,110),(124,80),(130,50),(150,24)], np.int32)
head = np.array([(120,0),(270,0),(262,150),(256,176),(238,186),(214,206),(200,214),(186,206),(168,190),(150,176),(120,140)], np.int32)
m_person = np.zeros((400, 400), np.uint8); cv2.fillPoly(m_person, [person], 255)
m_head = np.zeros((400, 400), np.uint8); cv2.fillPoly(m_head, [head], 255)
m_head &= m_person
m_shirt = m_person & ~m_head

# --- simplify: skin keeps its features, the busy shirt print becomes soft shapes
face = img.copy()
for _ in range(3): face = cv2.bilateralFilter(face, 9, 34, 7)
shirt = cv2.medianBlur(img, 11)
for _ in range(2): shirt = cv2.bilateralFilter(shirt, 9, 60, 9)
art = np.where(m_head[..., None] > 0, face, shirt)

# --- crisper features on the face (the smoothing softens them)
blur = cv2.GaussianBlur(art, (0, 0), 2.2)
sharp = cv2.addWeighted(art, 1.9, blur, -0.9, 0)
art = np.where(m_head[..., None] > 0, sharp, art)

# --- colour: warmer skin, more contrast, a livelier shirt print
lab = cv2.cvtColor(art, cv2.COLOR_BGR2LAB).astype(np.float32)
Lc = lab[..., 0] / 255.0
Lc = np.clip(0.5 + (Lc - 0.5) * np.where(m_head > 0, 1.22, 1.05), 0, 1)   # contrast
Lc = np.where(m_shirt > 0, Lc * 0.93, Lc)                      # the shirt was blowing out
lab[..., 0] = Lc * 255
lab[..., 2] += np.where(m_head > 0, 5, 0)                       # a touch more yellow in the skin
lab[..., 1] -= np.where(m_head > 0, 3, 0)                       # and less pink
chroma = np.where(m_shirt > 0, 1.6, 1.12)
lab[..., 1:] = 128 + (lab[..., 1:] - 128) * chroma[..., None]
# the smile: lift the teeth
teeth = np.zeros((400, 400), np.uint8)
cv2.fillPoly(teeth, [np.array([(170, 143), (180, 140), (191, 138), (200, 136), (203, 137), (198, 141), (190, 145), (180, 147), (172, 146)], np.int32)], 255)
teeth = cv2.GaussianBlur(teeth, (0, 0), 1.6) / 255.0
lab[..., 0] = lab[..., 0] * (1 - teeth) + np.maximum(lab[..., 0], 176) * teeth
lab[..., 1:] = lab[..., 1:] * (1 - teeth[..., None] * 0.35) + 128 * teeth[..., None] * 0.35
art = cv2.cvtColor(np.clip(lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR).astype(np.float32)

# --- volume: rounded shading toward the silhouette, a key light from the upper left
soft = cv2.GaussianBlur(m_person, (0, 0), 3)
dist = cv2.distanceTransform((soft > 127).astype(np.uint8), cv2.DIST_L2, 5)
hd = cv2.distanceTransform(m_head, cv2.DIST_L2, 5)
round_ = np.clip(dist / 38.0, 0, 1) ** 0.5
round_h = np.clip(hd / 26.0, 0, 1) ** 0.6
shade = np.where(m_head > 0, 0.82 + 0.18 * round_h, 0.84 + 0.16 * round_)
yy, xx = np.mgrid[0:400, 0:400].astype(np.float32)
key = 1.0 + 0.05 * np.clip(1 - np.hypot(xx - 150, yy - 40) / 260, 0, 1)
art = np.clip(art * (shade * key)[..., None], 0, 255)
# rim light on the right-facing edges (the locker lamp is lilac-white)
rim = (dist > 0) & (dist < 7) & (cv2.Sobel(soft.astype(np.float32), cv2.CV_32F, 1, 0, ksize=5) < -40)
rimc = np.array([236, 214, 222], np.float32)  # BGR, a pale lilac
art[rim] = art[rim] * 0.45 + rimc * 0.55

# --- crop with headroom, reduce, palette
def crop(a, border):
    p = cv2.copyMakeBorder(a, PAD, 0, 0, 0, border, value=0)
    return p[CY + PAD:CY + PAD + CS, CX:CX + CS]
small = cv2.resize(crop(art.astype(np.uint8), cv2.BORDER_REPLICATE), (N, N), interpolation=cv2.INTER_AREA)
mask = cv2.resize(crop(m_person, cv2.BORDER_CONSTANT), (N, N), interpolation=cv2.INTER_AREA) > 127
px = small[mask].reshape(-1, 3).astype(np.float32)
crit = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 40, 0.5)
cv2.setRNGSeed(7)
_, lbl, cent = cv2.kmeans(px, K, None, crit, 4, cv2.KMEANS_PP_CENTERS)
q = small.copy(); q[mask] = cent[lbl.flatten()].astype(np.uint8)

out = np.zeros((N, N, 4), np.uint8)
out[mask, :3] = q[mask]; out[mask, 3] = 255
# outline: one dark pixel around the figure
Pm = np.pad(mask, 1)
edge = (Pm[:-2, 1:-1] | Pm[2:, 1:-1] | Pm[1:-1, :-2] | Pm[1:-1, 2:]) & ~mask
out[edge] = (40, 28, 34, 255)  # BGR

cv2.imwrite(out_path, cv2.resize(out, (N * 5, N * 5), interpolation=cv2.INTER_NEAREST))
print('saved', out_path, N, K)
