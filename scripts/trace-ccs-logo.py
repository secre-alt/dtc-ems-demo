# Build clean pen strokes for the CCS blueprint trace.
#
#   python scripts/trace-ccs-logo.py     (needs numpy, opencv-python, pillow)
#
# Only the important shapes are traced: the shield, its rim, the field, the
# figure, the C-C-S monogram, the tech nodes, the arc lettering and the banner.
# Each is a smooth closed outline, so the pen glides instead of scribbling over
# every hairline of the artwork. Output: src/config/ccs-trace.json (900x830).
import json
import math

import cv2
import numpy as np
from PIL import Image

D = "public/assets/ccs/"
logo = np.array(Image.open(D + "logo.png").convert("RGBA"))
H, W = logo.shape[:2]
alpha = logo[..., 3] > 128
hsv = cv2.cvtColor(logo[..., :3], cv2.COLOR_RGB2HSV).astype(float)
sat, val = hsv[..., 1] / 255, hsv[..., 2] / 255
mask = [np.array(Image.open(f"{D}mask_{i}.png"))[..., 3] > 128 for i in range(7)]
rim, body, person, ccs, nodes, arc, ribbon = mask


def smooth_mask(m, sigma=2.2):
    b = cv2.GaussianBlur(m.astype("uint8") * 255, (0, 0), sigma)
    return b > 127


def chaikin(p, n=2):
    for _ in range(n):
        q = []
        for a, b in zip(p, p[1:] + p[:1]):
            q += [0.75 * a + 0.25 * b, 0.25 * a + 0.75 * b]
        p = q
    return p


def contours(m, min_area, holes=False, eps=1.6, sigma=2.2, only_holes=False, sharp=False):
    m = smooth_mask(m, sigma)
    mode = cv2.RETR_CCOMP if holes else cv2.RETR_EXTERNAL
    cs, hier = cv2.findContours(m.astype("uint8"), mode, cv2.CHAIN_APPROX_NONE)
    out = []
    for n, c in enumerate(cs):
        if only_holes and hier[0][n][3] < 0:
            continue
        if cv2.contourArea(c) < min_area:
            continue
        c = cv2.approxPolyDP(c, eps, True)[:, 0, :].astype(float)
        if len(c) < 4:
            continue
        pts = [np.array(p) for p in c] if sharp else chaikin([np.array(p) for p in c], 2)
        out.append([list(map(float, p)) for p in pts])
    return out


def close(m, k):
    ker = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))
    return cv2.morphologyEx(m.astype("uint8"), cv2.MORPH_CLOSE, ker) > 0


def largest(m):
    n, lab, stats, _ = cv2.connectedComponentsWithStats(m.astype("uint8"))
    return lab == 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))


def opened(m, k):
    ker = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))
    return cv2.morphologyEx(m.astype("uint8"), cv2.MORPH_OPEN, ker) > 0


white = alpha & (sat < 0.15) & (val > 0.8)
def fill_small_holes(m, max_area):
    m = m.astype("uint8")
    cs, hier = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
    for n, c in enumerate(cs):
        if hier[0][n][3] >= 0 and cv2.contourArea(c) < max_area:
            cv2.drawContours(m, [c], -1, 1, -1)
    return m > 0


# Letters: drop slivers, then close the small holes the node icons punch in them.
letters = fill_small_holes(opened(ccs & white, 9), 3500)
# Tech nodes become tidy hexagons rather than lumpy blobs.
def hexagons():
    out = []
    n, lab, stats, cent = cv2.connectedComponentsWithStats((nodes & ~white).astype("uint8"))
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] < 160:
            continue
        pts = np.argwhere(lab == i)[:, ::-1].astype("float32")
        (cx, cy), r = cv2.minEnclosingCircle(pts)
        r = max(9, min(r, 24))
        out.append([[cx + r * math.cos(math.pi / 3 * k + math.pi / 6), cy + r * math.sin(math.pi / 3 * k + math.pi / 6)] for k in range(6)])
    return out



# The three letters are drawn by hand as crisp outlines: in the artwork they touch
# each other and the node icons, so automatic tracing of them looks lumpy.
def place(poly, dx, dy):
    return [[x + dx, y + dy] for x, y in poly]


C = [(0, 10), (130, -2), (130, 52), (58, 52), (58, 200), (132, 208), (132, 258), (4, 226)]
C2 = [(0, 8), (150, 0), (150, 52), (70, 52), (70, 202), (150, 208), (150, 262), (0, 264)]
S = [(0, 14), (140, 0), (144, 56), (46, 64), (46, 92), (150, 110), (150, 232), (14, 250), (12, 196), (104, 190), (104, 160), (0, 142)]
class OPEN(list):
    """An open path: drawn as given instead of closed into a loop."""


INNER_ARC = [
    [(1 - t) ** 2 * 212 + 2 * (1 - t) * t * 450 + t**2 * 688, (1 - t) ** 2 * 290 + 2 * (1 - t) * t * 190 + t**2 * 290]
    for t in [i / 40 for i in range(41)]
]
GLYPHS = [place(C, 214, 252), place(C2, 382, 283), place(S, 534, 262)]


shield = close(alpha, 41)
shield[:22, :] = False  # the antenna pin on top is not the shield
ribbon_only = ribbon.copy()
ribbon_only[:500, 200:700] = False  # green letter shadows are not part of the banner

groups = [
    contours(shield, 4000),  # the whole shield silhouette
    [OPEN(INNER_ARC)],  # the curved top of the field behind the lettering
    contours(opened(person, 11), 300),  # figure
    GLYPHS,  # C, C, S drawn as clean blocky outlines
    contours(largest(close(ribbon_only, 9)), 3000),  # banner
]


def length(c):
    return sum(math.dist(a, b) for a, b in zip(c, c[1:]))


def resample(c, step=3.0):
    c = c + [c[0]]
    out = [c[0]]
    acc = 0.0
    for a, b in zip(c, c[1:]):
        seg = math.dist(a, b)
        while acc + seg >= step:
            t = (step - acc) / seg
            a = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
            out.append(a)
            seg = math.dist(a, b)
            acc = 0.0
        acc += seg
    out.append(c[0])
    return [[round(x, 1), round(y, 1)] for x, y in out]


strokes = []
tip = (450.0, 0.0)
for g in groups:
    left = list(g)
    while left:
        best = min(range(len(left)), key=lambda i: min(math.dist(tip, p) for p in left[i][:: max(1, len(left[i]) // 40)]))
        c = left.pop(best)
        if isinstance(c, OPEN):
            if math.dist(tip, c[-1]) < math.dist(tip, c[0]):
                c = OPEN(reversed(c))
            s = [[round(x, 1), round(y, 1)] for x, y in c]
            strokes.append(s)
            tip = s[-1]
            continue
        # start the loop at the point nearest the pen
        k = min(range(len(c)), key=lambda i: math.dist(tip, c[i]))
        c = c[k:] + c[:k]
        s = resample(c)
        strokes.append(s)
        tip = s[-1]

json.dump(strokes, open("src/config/ccs-trace.json", "w"), separators=(",", ":"))
print(len(strokes), "strokes,", int(sum(length(s) for s in strokes)), "px")
