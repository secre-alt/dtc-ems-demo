# Success effects for PromoDemoV2's summary cards, synthesized (no samples).
#
#   python scripts/generate-promo2-success-sfx.py     (needs numpy)
#
# promo2-whoosh  soft card swoosh      promo2-ding     bright check ding
# promo2-success rising sparkle that closes the list
import wave
from pathlib import Path

import numpy as np

RATE = 48000
OUT = Path(__file__).resolve().parent.parent / "public/assets/audio/promo2-earshot"
rng = np.random.default_rng(11)


def save(name, x, peak=0.8):
    x = x / np.max(np.abs(x)) * peak
    st = np.stack([x, np.roll(x, 40)], axis=1)
    with wave.open(str(OUT / f"{name}.wav"), "wb") as f:
        f.setnchannels(2)
        f.setsampwidth(2)
        f.setframerate(RATE)
        f.writeframes((st * 32767).astype("<i2").tobytes())


def t(l):
    return np.arange(int(RATE * l)) / RATE


def hz(n):
    return 440 * 2 ** ((n - 69) / 12)


def bell(n, l, g=1.0, decay=7):
    x = t(l)
    f = hz(n)
    s = np.sin(2 * np.pi * f * x) + 0.4 * np.sin(2 * np.pi * 2 * f * x) * np.exp(-6 * x) + 0.15 * np.sin(2 * np.pi * 3.01 * f * x) * np.exp(-12 * x)
    return g * s * np.minimum(1, x / 0.004) * np.exp(-decay * x)


# whoosh: filtered noise swell
x = t(0.42)
n = rng.uniform(-1, 1, len(x))
n = np.convolve(n, np.ones(9) / 9, mode="same") - np.convolve(n, np.ones(90) / 90, mode="same")
env = np.sin(np.pi * np.clip(x / 0.42, 0, 1)) ** 2
save("promo2-whoosh", n * env, 0.5)

# ding: two quick bells a fifth apart, like a checkmark landing
d = np.zeros(int(RATE * 0.55))
for at, note in ((0.0, 88), (0.07, 95)):
    s = bell(note, 0.5, 1.0 if note == 95 else 0.7)
    i = int(at * RATE)
    d[i : i + len(s)] += s[: len(d) - i]
save("promo2-ding", d, 0.75)

# success: rising arpeggio with a soft tail
s = np.zeros(int(RATE * 0.95))
for k, note in enumerate((84, 88, 91, 96, 100)):
    b = bell(note, 0.7, 0.8 + 0.05 * k, 5)
    i = int(k * 0.07 * RATE)
    s[i : i + len(b)] += b[: len(s) - i]
sp = rng.uniform(-1, 1, len(s)) * np.exp(-5 * t(0.95)) * 0.05
save("promo2-success", s + sp, 0.8)
print("ok")
