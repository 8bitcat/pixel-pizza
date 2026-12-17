# Den nya appikonen (p1, rapporten): bagaren med en stor pizza framför en glödande stenugn.
# Ritas i kod i 64×64 spelpixlar och förstoras ×16 till 1024×1024 RGB utan alfa (App Store-kravet).
#   python tools/ikon-bagare.py [ut.png]   (standard: app/ios/App/App/Assets.xcassets/AppIcon-Bagare.appiconset/AppIcon-Bagare.png)
import math, os, sys
from PIL import Image

N = 64
px = [[None] * N for _ in range(N)]
fg = set()          # figuren och pizzan (får sel-out-konturen); bakgrunden ritas med FG = False
FG = False
def put(x, y, c):
    if 0 <= x < N and 0 <= y < N:
        px[y][x] = c
        if FG: fg.add((x, y))
def rect(x0, y0, x1, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1): put(x, y, c)
def ell(cx, cy, rx, ry, c, test=None):
    for y in range(N):
        for x in range(N):
            d = ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2
            if d <= 1 and (test is None or test(x, y, d)): put(x, y, c)
def h(s): return tuple(int(s[i:i + 2], 16) for i in (1, 3, 5))

# --- bakgrund: tegelvägg och ugnsmun som glöder
BRICK, BRICK2, MORTAR = h('#8a3424'), h('#9c4030'), h('#5e2218')
for y in range(N):
    for x in range(N):
        row = y // 5; off = (row % 2) * 4
        put(x, y, MORTAR if y % 5 == 4 or (x + off) % 8 == 7 else (BRICK2 if (x + off) // 8 % 3 == 0 else BRICK))
# ugnsvalvet (bakom huvudet)
for y in range(N):
    for x in range(N):
        d = math.hypot((x + .5 - 32) / 27, (y + .5 - 30) / 25)
        if y <= 44 and d <= 1:
            put(x, y, h('#3a1810') if d > .9 else None)
for y in range(N):
    for x in range(N):
        d = math.hypot((x + .5 - 32) / 24, (y + .5 - 31) / 22)
        if y <= 44 and d <= 1:
            put(x, y, h('#ffe08a') if d < .45 else h('#ffb43c') if d < .7 else h('#f07a28') if d < .88 else h('#c84a1e'))
# valvets stenar
for a in range(0, 181, 15):
    r = math.radians(180 + a)
    for k in range(24, 28):
        x, y = int(32 + math.cos(r) * k * 27 / 26), int(30 + math.sin(r) * k * 25 / 26)
        if y <= 44: put(x, y, h('#b85a40') if a % 30 else h('#d07050'))

# --- bagaren
FG = True
SKIN, SKIN2, SKIN3 = h('#f2c8a0'), h('#dca27a'), h('#b87a58')
WHITE, WHITE2, WHITE3 = h('#fff8ec'), h('#e8dcc8'), h('#c8b8a0')
INK = h('#2a1c1e')
# kockmössan: puffig topp + band
ell(32, 11, 13, 7, WHITE)
ell(25, 12, 6, 5, WHITE); ell(39, 12, 6, 5, WHITE)
ell(32, 9, 8, 5, WHITE)
for x in range(20, 45):
    for y in range(4, 19):
        if px[y][x] == WHITE and (x > 38 and y > 10 or y > 15): put(x, y, WHITE2)
rect(22, 16, 42, 20, WHITE); rect(22, 20, 42, 20, WHITE2); rect(36, 16, 42, 20, WHITE2)
for x in range(22, 43, 4): put(x, 18, WHITE2)
# ansiktet
ell(32, 28, 10, 9.5, SKIN, lambda x, y, d: y >= 20)
for y in range(20, 38):
    for x in range(22, 43):
        if px[y][x] == SKIN and (x >= 38 or y >= 34): put(x, y, SKIN2)
rect(22, 21, 42, 21, SKIN3)    # skugga under mössan
# öron
rect(20, 26, 21, 30, SKIN2); rect(43, 26, 44, 30, SKIN3)
# ögon (glada) och ögonbryn
for ex in (27, 36):
    rect(ex, 25, ex + 1, 27, INK); put(ex, 25, h('#fff8ec'))
    rect(ex - 1, 23, ex + 2, 23, h('#5a3420'))
# kinder
rect(24, 29, 25, 30, h('#ec9080')); rect(39, 29, 40, 30, h('#e08070'))
# näsa
rect(31, 27, 33, 30, SKIN2); rect(31, 30, 33, 30, SKIN3); put(31, 27, SKIN)
# mustasch
MUS, MUS2 = h('#6a3a20'), h('#4a2614')
rect(26, 31, 38, 32, MUS); rect(24, 32, 27, 33, MUS); rect(37, 32, 40, 33, MUS)
put(23, 33, MUS2); put(41, 33, MUS2); rect(26, 32, 38, 32, MUS2)
# leende
rect(29, 34, 35, 34, h('#8a2a2a')); put(28, 33, h('#8a2a2a')); put(36, 33, h('#8a2a2a')); rect(30, 35, 34, 35, h('#c8504a'))
# hals och kockrock
rect(28, 38, 36, 40, SKIN2)
ell(32, 52, 21, 14, WHITE, lambda x, y, d: y >= 39)
for y in range(39, N):
    for x in range(N):
        if px[y][x] == WHITE and x >= 42: put(x, y, WHITE2)
# röd halsduk
RED, RED2 = h('#d9433b'), h('#a82a2a')
rect(26, 39, 38, 42, RED); rect(30, 43, 34, 45, RED); rect(26, 42, 38, 42, RED2); put(32, 45, RED2)
# knappar
for y in (47,): put(25, y, WHITE3); put(39, y, WHITE3)

# --- pizzan framför
cx, cy, rx, ry = 32, 53, 27, 10.5
CR, CR2, CR3 = h('#f0c070'), h('#d8964a'), h('#a86a30')
ell(cx, cy + 1.2, rx, ry, CR3)
ell(cx, cy, rx, ry, CR)
ell(cx, cy + .6, rx - .5, ry - .4, CR2, lambda x, y, d: d > .75 and y > cy)
ell(cx, cy, rx - 3, ry - 2.6, h('#d9433b'))
ell(cx, cy, rx - 4.5, ry - 3.6, h('#ffe9a0'))
ell(cx, cy - .3, rx - 9, ry - 6, h('#fff4c8'), lambda x, y, d: d < .5)
# ostbubblor
for (x, y) in [(18, 52), (26, 50), (40, 49), (45, 54), (30, 57), (21, 56), (37, 56)]: put(x, y, h('#f0c860'))
# pepperoni
for (x, y) in [(13, 51), (23, 48), (35, 47), (45, 50), (18, 56), (29, 52), (40, 55), (51, 54)]:
    rect(x, y, x + 3, y + 2, h('#b02a30')); rect(x + 1, y - 1, x + 2, y + 3, h('#b02a30'))
    put(x + 1, y, h('#d85858')); put(x, y + 1, h('#d04848')); rect(x + 2, y + 3, x + 2, y + 3, h('#801820')); put(x + 3, y + 2, h('#801820'))
# basilika
for (x, y) in [(28, 50), (38, 53), (22, 54), (46, 49), (34, 57)]:
    put(x, y, h('#45b964')); put(x + 1, y, h('#2f8f46'))
# ångor (utan kontur)
FG = False
for (x, y) in [(20, 40), (21, 39), (21, 38), (20, 37), (44, 40), (43, 39), (43, 38), (44, 37)]: put(x, y, h('#fff0d8'))
# händerna på kanten
FG = True
for hx in (4, 56):
    rect(hx, 49, hx + 3, 53, SKIN); rect(hx, 53, hx + 3, 53, SKIN2)

# --- sel-out-kontur: en mörkare ton runt figuren och pizzan (inte mot bakgrunden)
fig = fg
out = [row[:] for row in px]
for y in range(N):
    for x in range(N):
        if (x, y) in fig: continue
        if any((x + dx, y + dy) in fig for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            out[y][x] = INK
img = Image.new('RGB', (N, N))
for y in range(N):
    for x in range(N): img.putpixel((x, y), out[y][x] or h('#3a1810'))
ut = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'app', 'ios', 'App', 'App', 'Assets.xcassets', 'AppIcon-Bagare.appiconset', 'AppIcon-Bagare.png')
os.makedirs(os.path.dirname(os.path.abspath(ut)), exist_ok=True)
img.resize((1024, 1024), Image.NEAREST).save(ut)
print('ikon:', os.path.abspath(ut))
