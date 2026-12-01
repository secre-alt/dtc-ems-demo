# Original music and effects for PromoDemoV2, synthesized from math. No samples.
#
#   python scripts/generate-promo-v2-audio.py   (needs numpy)
#
# The finished files are committed, so this only runs to change the sound.
# The music is calm: warm chords, soft keys and a low pulse. It keeps
# PromoDemo's 100 beats a minute, so the same cuts land on the beat. It is a
# 16-bar loop with no seam: notes that run past the end carry on at the start.
import os
import wave

import numpy as np

RATE = 24000
BEAT = 0.6
BAR = BEAT * 4
BARS = 16
OUT = "public/assets/audio"
rng = np.random.default_rng(23)


def times(seconds):
    return np.arange(int(RATE * seconds)) / RATE


def noise(count):
    return rng.uniform(-1, 1, count)


def hz(note):
    return 440 * 2 ** ((note - 69) / 12)


def band(signal, low=0.0, high=RATE / 2):
    """A soft-edged band filter."""
    spectrum = np.fft.rfft(signal)
    f = np.fft.rfftfreq(len(signal), 1 / RATE)
    gain = 1 / (1 + (f / max(high, 1)) ** 6)
    if low > 0:
        gain = gain * (1 - 1 / (1 + (f / low) ** 6))
    return np.fft.irfft(spectrum * gain, len(signal))


def decay(t, speed, attack=0.002):
    return np.minimum(1, t / attack) * np.exp(-speed * t)


def save(name, left, right=None, peak=0.8, fade=True):
    right = left if right is None else right
    stereo = np.stack([left, right], axis=1)
    if fade:
        tail = min(len(stereo), int(RATE * 0.012))
        stereo[-tail:] *= np.linspace(1, 0, tail)[:, None]
    stereo = stereo * peak / np.max(np.abs(stereo))
    with wave.open(os.path.join(OUT, f"{name}.wav"), "wb") as file:
        file.setnchannels(2)
        file.setsampwidth(2)
        file.setframerate(RATE)
        file.writeframes((stereo * 32767).astype("<i2").tobytes())


# --- Effects -----------------------------------------------------------------


def air():
    """A soft breath of air for movement. 16 frames."""
    length = 0.53
    t = times(length)
    arc = np.sin(np.pi * t / length) ** 2.6
    low = band(noise(len(t)), 250, 1400)
    high = band(noise(len(t)), 1800, 6500)
    glide = t / length
    mix = (low * (1 - glide) + high * glide * 0.7) * arc
    pan = np.linspace(0.3, 0.7, len(t))
    save("promo2-air", mix * np.cos(pan * np.pi / 2), mix * np.sin(pan * np.pi / 2), 0.5)


def pop():
    """A small rounded tap."""
    t = times(0.19)
    pitch = 560 + 260 * np.exp(-45 * t)
    tone = np.sin(2 * np.pi * np.cumsum(pitch) / RATE) * decay(t, 30)
    tick = band(noise(len(t)), 3000, 8000) * decay(t, 240) * 0.18
    save("promo2-pop", tone + tick, peak=0.55)


def thump():
    """A deep, soft landing."""
    t = times(0.78)
    pitch = 48 + 70 * np.exp(-22 * t)
    low = np.sin(2 * np.pi * np.cumsum(pitch) / RATE) * decay(t, 6, 0.004)
    skin = band(noise(len(t)), 150, 900) * decay(t, 30) * 0.25
    save("promo2-thump", np.tanh(1.4 * (low + skin)), peak=0.8)


def rise():
    """A chord that swells up to a cut. 36 frames."""
    t = times(1.2)
    grow = (t / 1.2) ** 2.2
    tone = sum(np.sin(2 * np.pi * hz(n) * t) for n in (62, 69, 74, 78)) / 4
    breath = band(noise(len(t)), 1500, 7000) * 0.35
    save("promo2-rise", (tone + breath) * grow, peak=0.45)


def bell(t, note, speed):
    f = hz(note)
    return decay(t, speed, 0.006) * (
        np.sin(2 * np.pi * f * t)
        + 0.22 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-5 * t)
        + 0.1 * np.sin(2 * np.pi * f * 4.01 * t) * np.exp(-14 * t)
    )


def chime():
    t = times(1.4)
    left = np.zeros(len(t))
    right = np.zeros(len(t))
    for index, note in enumerate([74, 81, 86, 90]):
        start = int(index * 0.09 * RATE)
        voice = bell(t[: len(t) - start], note, 4.2)
        side = 0.35 if index % 2 else 0.65
        left[start:] += voice * side
        right[start:] += voice * (1 - side)
    echo = int(0.23 * RATE)
    left[echo:] += 0.22 * right[:-echo]
    right[echo:] += 0.22 * left[:-echo]
    save("promo2-chime", left, right, 0.5)


# --- Music -------------------------------------------------------------------

# One chord a bar, in D major: Dmaj9, Bm9, Gmaj9, A6.
CHORDS = [
    (38, [57, 61, 64, 66]),
    (35, [57, 61, 62, 66]),
    (31, [54, 57, 59, 62]),
    (33, [52, 57, 61, 66]),
]


def music():
    total = int(RATE * BAR * BARS)
    pad = np.zeros((2, total))
    keys = np.zeros((2, total))
    bass = np.zeros(total)
    pulse = np.zeros(total)
    shaker = np.zeros((2, total))

    def place(track, at, sound):
        index = (int(at * RATE) + np.arange(len(sound))) % total
        np.add.at(track, index, sound)

    k = times(0.4)
    kick = np.sin(2 * np.pi * np.cumsum(46 + 60 * np.exp(-28 * k)) / RATE) * decay(k, 10, 0.004)
    h = times(0.09)
    grain = band(noise(len(h)), 5000, 10000) * decay(h, 55, 0.012)

    for bar in range(BARS):
        root, chord = CHORDS[bar % len(CHORDS)]
        at = bar * BAR
        # Pad: each chord swells in and crosses into the next.
        p = times(BAR + 0.9)
        shape = np.sin(np.pi / 2 * np.minimum(1, p / 0.9)) ** 2
        shape *= np.sin(np.pi / 2 * np.minimum(1, (BAR + 0.9 - p) / 0.9)) ** 2
        for side, detune in ((0, 0.9965), (1, 1.0035)):
            voice = np.zeros(len(p))
            for note in chord:
                f = hz(note) * detune
                voice += sum(np.sin(2 * np.pi * f * n * p) / n**2.1 for n in range(1, 6))
            place(pad[side], at, voice * shape / len(chord))
        # Keys: a few soft notes with an echo, busier in the second half.
        notes = [(0, 3), (1.5, 1), (2.5, 2)]
        if bar >= BARS // 2:
            notes += [(3, 3), (3.5, 0)]
        for beat, pick in notes:
            q = times(0.9)
            tone = bell(q, chord[pick] + 12, 6.5) * np.minimum(1, (0.9 - q) / 0.1)
            side = int(beat) % 2
            place(keys[side], at + beat * BEAT, tone)
            place(keys[1 - side], at + (beat + 0.75) * BEAT, tone * 0.34)
            place(keys[side], at + (beat + 1.5) * BEAT, tone * 0.13)
        # A long low note under each bar.
        b = times(BAR)
        low = np.sin(2 * np.pi * hz(root) * b) + 0.3 * np.sin(2 * np.pi * hz(root + 12) * b)
        place(bass, at, low * np.minimum(1, b / 0.08) * np.minimum(1, (BAR - b) / 0.15))
        # A heartbeat on beats 1 and 3, and a light shaker between beats.
        for beat in (0, 2):
            place(pulse, at + beat * BEAT, kick)
        for beat in range(4):
            side = beat % 2
            place(shaker[side], at + (beat + 0.5) * BEAT, grain)
            place(shaker[1 - side], at + (beat + 0.5) * BEAT, grain * 0.5)

    clock = np.arange(total) / RATE
    since = np.mod(clock, BEAT * 2)
    duck = 1 - 0.38 * np.exp(-since * 9) * np.minimum(1, since / 0.012)

    def mix(side):
        soft = np.fft.rfft(pad[side])
        f = np.fft.rfftfreq(total, 1 / RATE)
        # Filtered round the loop, so the ends still meet.
        soft *= (1 / (1 + (f / 2600) ** 4)) * (1 - 1 / (1 + (f / 150) ** 4))
        return (
            np.fft.irfft(soft, total) * 0.5 * duck
            + keys[side] * 0.17
            + bass * 0.26 * duck
            + pulse * 0.42
            + shaker[side] * 0.1
        )

    save("promo2-music", np.tanh(mix(0)), np.tanh(mix(1)), 0.7, fade=False)


os.makedirs(OUT, exist_ok=True)
air()
pop()
thump()
rise()
chime()
music()
print("Wrote the PromoDemoV2 music and effects")
