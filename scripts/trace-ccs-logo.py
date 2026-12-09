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


def contours(m, min_area, holes=False, eps=1.6, sigma=2.2, only_holes=False):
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
        pts = chaikin([np.array(p) for p in c], 2)
        out.append([list(map(float, p)) for p in pts])
    return out


def close(m, k):
    ker = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))
    return cv2.morphologyEx(m.astype("uint8"), cv2.MORPH_CLOSE, ker) > 0


def opened(m, k):
    ker = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))
    return cv2.morphologyEx(m.astype("uint8"), cv2.MORPH_OPEN, ker) > 0


white = alpha & (sat < 0.2) & (val > 0.6)
groups = [
    contours(alpha, 4000),  # the whole shield silhouette
    contours(rim & ~ribbon, 1500, holes=True, only_holes=True),  # inner edge of the white rim
    contours(opened(person, 11), 300),  # figure
    contours(ccs & white, 400, holes=True),  # C, C, S
    contours(nodes, 120, sigma=1.4),  # hex nodes
    contours(close(arc, 25), 800),  # arc lettering band
    contours(close(ribbon, 9), 3000, holes=True),  # banner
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
        # start the loop at the point nearest the pen
        k = min(range(len(c)), key=lambda i: math.dist(tip, c[i]))
        c = c[k:] + c[:k]
        s = resample(c)
        strokes.append(s)
        tip = s[-1]

json.dump(strokes, open("src/config/ccs-trace.json", "w"), separators=(",", ":"))
print(len(strokes), "strokes,", int(sum(length(s) for s in strokes)), "px")
