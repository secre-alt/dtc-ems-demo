# Original music for EnrollmentStepsV2, synthesized from math. No samples.
#
#   python scripts/generate-enrollment-v2-music.py   (needs numpy)
#
# Three seamless 8-bar loops at 108 beats a minute: "sparse" for the intro,
# "journey" for the route (a light train-like pulse with plucked chords) and
# "recap" for the ending. The video crossfades between them.
import os
import wave

import numpy as np

RATE = 24000
BEAT = 60 / 108
BAR = BEAT * 4
BARS = 8
OUT = "public/assets/audio"
rng = np.random.default_rng(41)
LEN = int(RATE * BAR * BARS)
TAIL = int(RATE * 3)


def hz(note):
    return 440 * 2 ** ((note - 69) / 12)


def place(track, start, sound):
    i = int(start * RATE)
    end = min(len(track), i + len(sound))
    if i < len(track):
        track[i:end] += sound[: end - i]


def pluck(note, length=1.2, gain=0.5):
    t = np.arange(int(RATE * length)) / RATE
    f = hz(note)
    body = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-9 * t) + 0.15 * np.sin(2 * np.pi * 3 * f * t) * np.exp(-14 * t)
    return gain * body * np.minimum(1, t / 0.003) * np.exp(-3.2 * t)


def pad(notes, length, gain=0.16):
    t = np.arange(int(RATE * length)) / RATE
    out = np.zeros_like(t)
    for n in notes:
        f = hz(n)
        out += np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 1.004 * t)
    env = np.minimum(1, t / 0.5) * np.minimum(1, (length - t) / 0.6)
    return gain * out / len(notes) * env


def bass(note, length=0.5, gain=0.5):
    t = np.arange(int(RATE * length)) / RATE
    f = hz(note)
    return gain * (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t)) * np.minimum(1, t / 0.01) * np.exp(-4 * t)


def kick(gain=0.5):
    t = np.arange(int(RATE * 0.25)) / RATE
    return gain * np.sin(2 * np.pi * (50 + 90 * np.exp(-30 * t)) * t) * np.exp(-14 * t)


def tick(gain=0.12, length=0.05, bright=1.0):
    n = int(RATE * length)
    x = rng.uniform(-1, 1, n)
    x = np.diff(x, prepend=0) if bright else x  # high-passed noise
    return gain * x * np.exp(-np.arange(n) / RATE * 70)


# Chords per bar (root, then the rest), in a bright major key.
CHORDS = [
    (48, [60, 64, 67, 71]),  # Cmaj7
    (43, [59, 62, 67, 71]),  # G
    (45, [57, 60, 64, 67]),  # Am7
    (41, [57, 60, 65, 69]),  # Fmaj7
    (48, [60, 64, 67, 72]),
    (43, [59, 62, 67, 74]),
    (41, [57, 60, 65, 72]),
    (43, [59, 62, 67, 71]),
]


def render(kind):
    track = np.zeros(LEN + TAIL)
    for bar, (root, notes) in enumerate(CHORDS):
        t0 = bar * BAR
        place(track, t0, pad(notes, BAR + 0.4, 0.2 if kind == "sparse" else 0.14))
        if kind == "sparse":
            place(track, t0, pluck(notes[0] + 12, 1.6, 0.34))
            place(track, t0 + 2 * BEAT, pluck(notes[2] + 12, 1.6, 0.26))
            place(track, t0, tick(0.05, 0.04))
            place(track, t0 + 2 * BEAT, tick(0.04, 0.04))
            continue
        arp = [notes[0], notes[1], notes[2], notes[3], notes[2], notes[1], notes[2], notes[3]]
        for i, n in enumerate(arp):
            lift = 12 if kind == "recap" else 0
            place(track, t0 + i * BEAT / 2, pluck(n + lift, 0.9, 0.3 if i % 2 == 0 else 0.2))
        for b in range(4):
            place(track, t0 + b * BEAT, kick(0.38 if kind == "journey" else 0.26) if b in (0, 2) else tick(0.06, 0.03))
            place(track, t0 + b * BEAT + BEAT / 2, tick(0.14 if kind == "journey" else 0.09, 0.05))
            place(track, t0 + b * BEAT + BEAT / 4, tick(0.05, 0.03))
            place(track, t0 + b * BEAT + 3 * BEAT / 4, tick(0.05, 0.03))
        place(track, t0, bass(root, BEAT * 1.8, 0.5))
        place(track, t0 + 2 * BEAT, bass(root, BEAT * 1.8, 0.42))
        place(track, t0 + 3.5 * BEAT, bass(root + 7, BEAT * 0.5, 0.3))
        if kind == "recap" and bar % 2 == 0:
            place(track, t0, pluck(notes[3] + 24, 2.2, 0.22))
    looped = track[:LEN].copy()
    looped[: len(track) - LEN] += track[LEN:]
    return looped


def save(name, mono):
    stereo = np.stack([mono, np.roll(mono, int(RATE * 0.011))], axis=1)
    stereo = stereo * 0.8 / np.max(np.abs(stereo))
    with wave.open(os.path.join(OUT, f"{name}.wav"), "wb") as file:
        file.setnchannels(2)
        file.setsampwidth(2)
        file.setframerate(RATE)
        file.writeframes((stereo * 32767).astype("<i2").tobytes())


for kind in ("sparse", "journey", "recap"):
    save(f"enrollment-v2-music-{kind}", render(kind))
    print("made", kind)
