# Original music and effects for PromoDemo, synthesized from math. No samples.
#
#   python scripts/generate-promo-audio.py   (needs numpy)
#
# The finished files are committed, so this only runs to change the sound.
# The music is 100 beats a minute: one beat is 18 video frames at 30 fps, and
# PromoDemo cuts its scenes on those beats.
import os
import wave

import numpy as np

RATE = 24000
BEAT = 0.6
BAR = BEAT * 4
OUT = "public/assets/audio"
rng = np.random.default_rng(11)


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


def sweep(seconds, start, end, width=0.7):
    """Moving air: noise through a band whose pitch glides."""
    count = int(RATE * seconds)
    source = noise(count)
    out = np.zeros(count)
    low = mid = 0.0
    for i in range(count):
        f = 2 * np.sin(np.pi * (start * (end / start) ** (i / count)) / RATE)
        low += f * mid
        high = source[i] - low - width * mid
        mid += f * high
        out[i] = mid
    return out


def decay(t, speed, attack=0.002):
    return np.minimum(1, t / attack) * np.exp(-speed * t)


def save(name, left, right=None, peak=0.8):
    right = left if right is None else right
    stereo = np.stack([left, right], axis=1)
    fade = min(len(stereo), int(RATE * 0.01))
    stereo[-fade:] *= np.linspace(1, 0, fade)[:, None]
    stereo *= peak / np.max(np.abs(stereo))
    with wave.open(os.path.join(OUT, f"{name}.wav"), "wb") as file:
        file.setnchannels(2)
        file.setsampwidth(2)
        file.setframerate(RATE)
        file.writeframes((stereo * 32767).astype("<i2").tobytes())


# --- Effects -----------------------------------------------------------------


def whoosh():
    # 14 frames, so it finishes before the cut it leads into.
    LENGTH = 0.46
    t = times(LENGTH)
    arc = np.sin(np.pi * t / LENGTH) ** 2.2
    air = sweep(LENGTH, 280, 5200) * arc
    low = sweep(LENGTH, 90, 420, 0.5) * arc
    pan = np.linspace(0.25, 0.75, len(t))
    mix = air + 0.8 * low
    save("promo-whoosh", mix * np.cos(pan * np.pi / 2), mix * np.sin(pan * np.pi / 2), 0.75)


def riser():
    t = times(1.2)
    grow = (t / 1.2) ** 2.4
    tone = np.sin(2 * np.pi * np.cumsum(180 + 900 * (t / 1.2) ** 2) / RATE)
    save("promo-riser", (sweep(1.2, 300, 7000) * 0.9 + tone * 0.22) * grow, peak=0.6)


def impact():
    t = times(1.1)
    pitch = 42 + 95 * np.exp(-18 * t)
    boom = np.sin(2 * np.pi * np.cumsum(pitch) / RATE) * decay(t, 4.2)
    crack = band(noise(len(t)), 900, 6000) * decay(t, 26)
    tail = band(noise(len(t)), 200, 2200) * decay(t, 5) * 0.16
    body = np.tanh(1.7 * (boom + 0.45 * crack))
    save("promo-impact", body + tail, body + np.roll(tail, 160), 0.85)


def pop():
    t = times(0.16)
    pitch = 420 + 720 * (1 - np.exp(-55 * t))
    tone = np.sin(2 * np.pi * np.cumsum(pitch) / RATE) * decay(t, 32)
    save("promo-pop", tone + band(noise(len(t)), 2500, 7000) * decay(t, 170) * 0.2, peak=0.6)


def bell(t, note, speed):
    f = hz(note)
    return decay(t, speed, 0.004) * (
        np.sin(2 * np.pi * f * t)
        + 0.35 * np.sin(2 * np.pi * f * 2.01 * t) * np.exp(-6 * t)
        + 0.16 * np.sin(2 * np.pi * f * 3.02 * t) * np.exp(-11 * t)
    )


def chime(name, notes, gap, seconds, speed, peak):
    t = times(seconds)
    left = np.zeros(len(t))
    right = np.zeros(len(t))
    for index, note in enumerate(notes):
        start = int(index * gap * RATE)
        voice = bell(t[: len(t) - start], note, speed)
        side = 0.35 if index % 2 else 0.65
        left[start:] += voice * side
        right[start:] += voice * (1 - side)
    echo = int(0.19 * RATE)
    left[echo:] += 0.24 * right[:-echo]
    right[echo:] += 0.24 * left[:-echo]
    save(name, left, right, peak)


# --- Music -------------------------------------------------------------------

# One chord a bar, in F major: Fmaj7, Am7, Dm9, Bbmaj7.
CHORDS = [
    (41, [57, 60, 64, 65]),
    (45, [57, 60, 64, 67]),
    (38, [57, 60, 64, 65]),
    (46, [57, 58, 62, 65]),
]
# The first two bars lead in; the beat arrives with the logo.
DROP = 2


def music(bars=31):
    total = int(RATE * BAR * bars)
    drums = np.zeros(total)
    bass = np.zeros(total)
    pad = np.zeros((2, total))
    pluck = np.zeros((2, total))
    hats = np.zeros((2, total))

    def place(track, at, sound):
        start = int(at * RATE)
        end = min(total, start + len(sound))
        if end > start:
            track[start:end] += sound[: end - start]

    k = times(0.34)
    kick = np.tanh(
        1.8 * np.sin(2 * np.pi * np.cumsum(46 + 110 * np.exp(-34 * k)) / RATE) * decay(k, 11)
    )
    c = times(0.22)
    clap = band(noise(len(c)), 900, 5200) * (
        decay(c, 20) + 0.6 * decay(np.maximum(0, c - 0.012), 60) * (c > 0.012)
    )
    h = times(0.07)
    hat = band(noise(len(h)), 5800, 11000) * decay(h, 75)

    for bar in range(bars):
        root, chord = CHORDS[bar % len(CHORDS)]
        at = bar * BAR
        # Pad: slow, wide chords.
        p = times(BAR + 0.5)
        shape = np.minimum(1, p / 0.5) * np.minimum(1, (BAR + 0.5 - p) / 0.5)
        for side, detune in ((0, 0.997), (1, 1.003)):
            voice = np.zeros(len(p))
            for note in chord:
                f = hz(note) * detune
                voice += sum(np.sin(2 * np.pi * f * n * p) / n**1.9 for n in range(1, 6))
            place(pad[side], at, voice * shape / len(chord))
        # Plucks: eighth notes up and down the chord.
        steps = [0, 2, 1, 3, 2, 3, 1, 2]
        for step, pick in enumerate(steps):
            if bar < DROP and step % 2:
                continue
            q = times(0.3)
            f = hz(chord[pick] + 12)
            tone = (np.sin(2 * np.pi * f * q) + 0.3 * np.sin(4 * np.pi * f * q)) * decay(q, 15)
            side = step % 2
            place(pluck[side], at + step * BEAT / 2, tone)
            place(pluck[1 - side], at + step * BEAT / 2 + BEAT * 0.75, tone * 0.3)
        if bar < DROP:
            continue
        for beat in range(4):
            when = at + beat * BEAT
            place(drums, when, kick)
            if beat % 2:
                place(drums, when, clap * 0.42)
            for half, level in ((0.5, 0.34), (0.25, 0.13), (0.75, 0.13)):
                side = int(half == 0.75)
                place(hats[side], when + half * BEAT, hat * level)
                place(hats[1 - side], when + half * BEAT, hat * level * 0.6)
        # Bass: the root, bouncing between the kicks.
        for offset, length, lift in ((0.5, 0.5, 0), (1.5, 0.35, 0), (2.5, 0.5, 0), (3.25, 0.25, 12), (3.5, 0.45, 0)):
            b = times(length * BEAT)
            f = hz(root + lift - 12 if root + lift > 43 else root + lift)
            tone = np.tanh(1.6 * (np.sin(2 * np.pi * f * b) + 0.28 * np.sin(4 * np.pi * f * b)))
            place(bass, at + offset * BEAT, tone * np.minimum(1, b / 0.008) * np.minimum(1, (length * BEAT - b) / 0.03))

    # The pad and bass dip on each kick, which makes the track pulse.
    clock = times(total / RATE)[:total]
    since = np.mod(clock, BEAT)
    duck = np.where(clock < DROP * BAR, 1.0, 1 - 0.62 * np.exp(-since * 11))
    opening = np.clip(clock / 1.5, 0, 1)
    left = (
        drums * 0.88
        + bass * 0.44 * duck
        + band(pad[0], 160, 3200) * 0.34 * duck
        + pluck[0] * 0.13
        + hats[0] * 0.5
    ) * opening
    right = (
        drums * 0.88
        + bass * 0.44 * duck
        + band(pad[1], 160, 3200) * 0.34 * duck
        + pluck[1] * 0.13
        + hats[1] * 0.5
    ) * opening
    save("promo-music", np.tanh(left * 0.85), np.tanh(right * 0.85), 0.78)


os.makedirs(OUT, exist_ok=True)
whoosh()
riser()
impact()
pop()
chime("promo-ding", [77, 81, 84], 0.075, 1.2, 4.6, 0.6)
chime("promo-shimmer", [72, 76, 79, 84, 88, 91], 0.055, 1.6, 3.6, 0.5)
music()
print("Wrote the promo music and effects")
