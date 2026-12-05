# Sound effects for EnrollmentStepsV2, synthesized from math. No samples.
#
#   python scripts/generate-enrollment-v2-sfx.py   (needs numpy)
#
# Writes public/assets/audio/v2-*.wav: coin, success, stamp, ping1-3, whoosh,
# beep, step, scratch, pop, confetti, swish.
import os
import wave

import numpy as np

RATE = 24000
OUT = "public/assets/audio"
rng = np.random.default_rng(7)


def t_(seconds):
    return np.arange(int(RATE * seconds)) / RATE


def lowpass(x, cutoff):
    spec = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / RATE)
    return np.fft.irfft(spec / (1 + (f / cutoff) ** 4), len(x))


def highpass(x, cutoff):
    return x - lowpass(x, cutoff)


def bell(freq, length, gain=1.0, decay=7.0):
    t = t_(length)
    body = np.sin(2 * np.pi * freq * t) + 0.45 * np.sin(2 * np.pi * freq * 2.76 * t) * np.exp(-12 * t) + 0.25 * np.sin(2 * np.pi * freq * 5.4 * t) * np.exp(-20 * t)
    return gain * body * np.minimum(1, t / 0.002) * np.exp(-decay * t)


def mix(length, parts):
    out = np.zeros(int(RATE * length))
    for start, sound in parts:
        i = int(start * RATE)
        out[i:i + len(sound)] += sound[: max(0, len(out) - i)]
    return out


def save(name, mono, peak=0.8):
    mono = mono * peak / np.max(np.abs(mono))
    tail = min(len(mono), int(RATE * 0.01))
    mono[-tail:] *= np.linspace(1, 0, tail)
    stereo = np.stack([mono, mono], axis=1)
    with wave.open(os.path.join(OUT, f"v2-{name}.wav"), "wb") as file:
        file.setnchannels(2)
        file.setsampwidth(2)
        file.setframerate(RATE)
        file.writeframes((stereo * 32767).astype("<i2").tobytes())
    print("made", name, round(len(mono) / RATE, 2), "s")


# Coin: two bright metallic clinks.
save("coin", mix(0.7, [(0, bell(1318, 0.5, 0.8, 9)), (0.11, bell(1760, 0.55, 1.0, 8))]))
# Success: a rising four-note chime.
save("success", mix(1.0, [(i * 0.085, bell(f, 0.8, 0.8, 5)) for i, f in enumerate([523, 659, 784, 1047])]))
# Stamp: a soft thud with a paper click.
t = t_(0.3)
thud = np.sin(2 * np.pi * (60 + 90 * np.exp(-40 * t)) * t) * np.exp(-16 * t)
click = highpass(rng.uniform(-1, 1, len(t)), 1500) * np.exp(-90 * t) * 0.5
save("stamp", thud + click)
# Pings that step up, one per revealed stop.
for i, f in enumerate([784, 880, 1047]):
    save(f"ping{i + 1}", bell(f, 0.5, 1.0, 8))
# Whoosh: a rising band of air.
t = t_(0.55)
air = lowpass(rng.uniform(-1, 1, len(t)), 3500)
env = np.sin(np.pi * np.clip(t / 0.55, 0, 1)) ** 2
save("whoosh", highpass(air, 300) * env)
# Beep: monitor blip.
t = t_(0.12)
save("beep", np.sin(2 * np.pi * 1000 * t) * np.minimum(1, t / 0.004) * np.exp(-18 * t))
# Footstep: a muffled tap.
t = t_(0.1)
save("step", lowpass(rng.uniform(-1, 1, len(t)), 500) * np.exp(-45 * t) + np.sin(2 * np.pi * 110 * t) * np.exp(-40 * t) * 0.6)
# Pencil scratch.
t = t_(0.24)
scr = highpass(lowpass(rng.uniform(-1, 1, len(t)), 6000), 1800) * (0.6 + 0.4 * np.sin(2 * np.pi * 38 * t)) * np.sin(np.pi * t / 0.24)
save("scratch", scr)
# Pop.
t = t_(0.15)
save("pop", np.sin(2 * np.pi * (380 + 420 * (1 - np.exp(-30 * t))) * t) * np.exp(-26 * t))
# Confetti burst: noise pop plus a sparkle.
t = t_(0.7)
burst = highpass(rng.uniform(-1, 1, len(t)), 800) * np.exp(-12 * t)
save("confetti", burst + mix(0.7, [(0.02, bell(1568, 0.4, 0.35, 9)), (0.08, bell(2093, 0.4, 0.3, 10))]))
# Paper swish.
t = t_(0.2)
save("swish", highpass(rng.uniform(-1, 1, len(t)), 2500) * np.sin(np.pi * t / 0.2) ** 2)
