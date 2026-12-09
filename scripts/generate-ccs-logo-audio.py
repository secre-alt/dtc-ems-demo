# Original soundtrack for CcsLogoReveal, synthesized from math. No samples.
#
#   python scripts/generate-ccs-logo-audio.py   (needs numpy)
#
# 30 seconds (20 s of events at 1.5x): a quiet blueprint hum with scan ticks, a riser into the glow at
# 10.3 s, then a warm music-box tune over pads and a soft shaker for the
# Christmas scene. Frame times match src/CcsLogoReveal.tsx (30 fps).
import os
import wave

import numpy as np

RATE = 32000
K = 1.5  # the video plays its 20 s of events 1.5x slower
DUR = 30.0
OUT = "public/assets/audio"
rng = np.random.default_rng(7)
N = int(RATE * DUR)
mix = np.zeros(N)


def hz(n):
    return 440 * 2 ** ((n - 69) / 12)


def put(t, s, g=1.0):
    i = int(t * K * RATE)
    if i >= N:
        return
    e = min(N, i + len(s))
    mix[i:e] += g * s[: e - i]


def tt(l):
    return np.arange(int(RATE * l)) / RATE


def bell(n, l=2.2, g=0.4):
    t = tt(l)
    f = hz(n)
    s = (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-5 * t)
         + 0.3 * np.sin(2 * np.pi * 5.4 * f * t) * np.exp(-9 * t))
    return g * s * np.minimum(1, t / 0.002) * np.exp(-2.4 * t)


def pad(notes, l, g=0.12):
    t = tt(l)
    o = sum(np.sin(2 * np.pi * hz(n) * t) + 0.5 * np.sin(2 * np.pi * hz(n) * 1.005 * t) for n in notes)
    return g * o / len(notes) * np.minimum(1, t / 0.9) * np.minimum(1, (l - t) / 0.9)


def noise(l, lo=0.0):
    x = rng.uniform(-1, 1, int(RATE * l))
    return np.diff(x, prepend=0) if lo else x


def tick(g=0.1, f=2400):
    t = tt(0.04)
    return g * np.sin(2 * np.pi * f * t) * np.exp(-90 * t)


# Blueprint: low hum and scan ticks that climb while the outline draws.
put(0, pad([33, 40, 45], 10.2 * K, 0.16))
for k in range(30):  # sheet plotting, then the pen stroke
    put(0.1 + k * 0.05, tick(0.05, 1500 + k * 20))
t = tt(1.5)
put(1.1, noise(1.5, 1) * np.sin(np.pi * t / 1.5) * 0.12 + 0.1 * np.sin(2 * np.pi * (500 + 700 * t / 1.5) * t) * np.sin(np.pi * t / 1.5))
for k in range(70):
    put(2.05 + k * 0.06, tick(0.07, 1800 + k * 38))
for s in (1.0, 2.0, 3.0):
    put(s, tick(0.12, 3200))
    put(s + 0.09, tick(0.1, 3900))

# Build: thunk as the extrusion grows, a shimmer, then a riser into the glow.
t = tt(0.5)
put(5.2, 0.5 * np.sin(2 * np.pi * (60 + 80 * np.exp(-18 * t)) * t) * np.exp(-9 * t))
for k, n in enumerate((81, 84, 88, 93)):
    put(7.4 + k * 0.12, bell(n, 1.6, 0.16))
L = 2.6 * K
t = tt(L)
rise = noise(L, 1) * (t / L) ** 2 * 0.34 + np.sin(2 * np.pi * (200 + 900 * (t / L) ** 2) * t) * (t / L) ** 2 * 0.12
put(7.7, rise)

# The glow: boom, bright chord and a whoosh.
t = tt(1.6)
put(10.3, 0.7 * np.sin(2 * np.pi * (46 + 70 * np.exp(-12 * t)) * t) * np.exp(-3.2 * t))
for n in (72, 76, 79, 84, 88):
    put(10.3, bell(n, 3.4, 0.26))
put(10.2, noise(1.2, 1) * np.exp(-3 * tt(1.2)) * 0.22)

# Christmas: pads, a music-box tune (original), shaker and a final chime.
CH = [(60, [64, 67, 72]), (65, [69, 72, 77]), (67, [71, 74, 79]), (60, [64, 67, 72])]
BAR = 2.0
for b in range(5):
    r, ns = CH[b % 4]
    put(10.9 + b * BAR, pad(ns + [r - 12], BAR * K + 0.5), 1.0)
TUNE = [
    (0.0, 79), (0.5, 76), (1.0, 79), (1.5, 84),
    (2.0, 81), (2.5, 77), (3.0, 81), (3.5, 84),
    (4.0, 83), (4.5, 79), (5.0, 74), (5.5, 79),
    (6.0, 84), (7.0, 79), (7.5, 76), (8.0, 72),
]
for dt, n in TUNE:
    put(11.1 + dt, bell(n, 2.0, 0.3))
    if dt % 1.0 == 0:
        put(11.1 + dt, bell(n - 12, 2.0, 0.12))
for k in range(int((20 - 11) / 0.25)):
    put(11.0 + k * 0.25, noise(0.06, 1) * np.exp(-tt(0.06) * 50) * (0.07 if k % 2 == 0 else 0.04))
for k in range(16):  # letters appear (frame 390 on, 3 frames apart)
    put(13.0 + k * 0.1, tick(0.09, 3500 + 120 * k))
for n in (84, 88, 91, 96):
    put(17.6 + (n - 84) * 0.02, bell(n, 2.4, 0.2))

fade = np.minimum(1, (DUR - np.arange(N) / RATE) / 1.2)
mix *= fade
mix = mix / np.max(np.abs(mix)) * 0.8
st = np.stack([mix, np.roll(mix, int(RATE * 0.012))], axis=1)
os.makedirs(OUT, exist_ok=True)
with wave.open(os.path.join(OUT, "ccs-logo-reveal.wav"), "wb") as f:
    f.setnchannels(2)
    f.setsampwidth(2)
    f.setframerate(RATE)
    f.writeframes((st * 32767).astype("<i2").tobytes())
print("ok")
