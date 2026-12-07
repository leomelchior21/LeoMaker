import sys
from PIL import Image, ImageDraw, ImageFilter
src = Image.open(sys.argv[1]).convert('RGB').resize((400,400))
poly=[(180,12),(212,16),(234,38),(243,70),(256,95),(253,126),(244,146),(243,168),(268,190),(330,212),(372,240),(395,280),(400,400),(25,400),(28,330),(42,270),(68,228),(110,205),(150,190),(160,180),(148,160),(133,140),(126,110),(124,80),(130,50),(150,24)]
mask = Image.new('L',(400,400),0); ImageDraw.Draw(mask).polygon(poly, fill=255)
N=int(sys.argv[3]) if len(sys.argv)>3 else 56
bg=(200,198,210)
small = src.resize((N,N), Image.BOX)
m = mask.resize((N,N), Image.BOX).point(lambda v: 255 if v>110 else 0)
# boost contrast/saturation slightly
from PIL import ImageEnhance
small = ImageEnhance.Contrast(small).enhance(1.0); small = ImageEnhance.Color(small).enhance(1.12)
q = small.quantize(colors=40, method=Image.Quantize.MEDIANCUT).convert('RGB')
out = Image.new('RGB',(N,N),bg); out.paste(q,(0,0),m)
# dark outline around silhouette
px=out.load(); mp=m.load()
outline=(34,30,44)
for y in range(N):
  for x in range(N):
    if mp[x,y]==0:
      for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
        xx,yy=x+dx,y+dy
        if 0<=xx<N and 0<=yy<N and mp[xx,yy]==255: px[x,y]=outline; break
# transparent version too
rgba = out.convert('RGBA'); a=rgba.load()
for y in range(N):
  for x in range(N):
    if out.getpixel((x,y))==bg: a[x,y]=(0,0,0,0)
rgba.resize((N*16,N*16), Image.NEAREST).save(sys.argv[2])
