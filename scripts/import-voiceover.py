# Uses MP3s you downloaded yourself as PromoDemoV2's voiceover. No API key.
#
#   python scripts/import-voiceover.py
#
# Put one MP3 per line in voice-input/, named as in src/config/voiceover.json,
# such as hook.mp3. Run it with an empty folder to see every name and its words.
import json
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONFIG = ROOT / "src/config/voiceover.json"
IN = ROOT / "voice-input"
OUT = ROOT / "public/assets/voiceover"

# kbit/s for MPEG-1 and MPEG-2 layer III, and sample rates by MPEG version.
RATES_1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
RATES_2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]
SAMPLES = {3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000]}


def seconds_of(data):
    """Adds up the MP3 frames, so any bit rate works."""
    at, total = 0, 0.0
    if data[:3] == b"ID3" and len(data) > 10:
        at = 10 + (data[6] << 21 | data[7] << 14 | data[8] << 7 | data[9])
    while at + 4 <= len(data):
        first, second, third = data[at], data[at + 1], data[at + 2]
        version, layer = second >> 3 & 3, second >> 1 & 3
        rate, sample = third >> 4, third >> 2 & 3
        if first != 0xFF or second >> 5 != 7 or version == 1 or layer != 1 or rate in (0, 15) or sample == 3:
            at += 1
            continue
        bits = (RATES_1 if version == 3 else RATES_2)[rate] * 1000
        hertz = SAMPLES[version][sample]
        per_frame = 1152 if version == 3 else 576
        total += per_frame / hertz
        at += per_frame // 8 * bits // hertz + (third >> 1 & 1)
    return total


def main():
    lines = json.loads(CONFIG.read_text(encoding="utf-8-sig"))["lines"]
    IN.mkdir(exist_ok=True)
    found = {}
    for name in lines:
        # Windows can hide ".mp3", which leads to "hook.mp3.mp3".
        for file in (IN / f"{name}.mp3", IN / f"{name}.mp3.mp3"):
            if file.is_file():
                found[name] = file
                break

    missing = [name for name in lines if name not in found]
    if missing:
        print("Still missing (file name, then the words to generate):")
        for name in missing:
            print(f"  {name}.mp3\n      {lines[name]}")
    if not found:
        sys.exit(f"\nPut your MP3s in {IN.name}/ and run this again.")

    lengths = {name: seconds_of(file.read_bytes()) for name, file in found.items()}
    bad = [found[name].name for name, length in lengths.items() if length < 0.2]
    if bad:
        sys.exit("Not readable as MP3: " + ", ".join(bad))

    OUT.mkdir(parents=True, exist_ok=True)
    done = {}
    for name, file in found.items():
        shutil.copyfile(file, OUT / f"{name}.mp3")
        done[name] = {"file": f"{name}.mp3", "text": lines[name], "seconds": round(lengths[name], 2)}
    (OUT / "voiceover.json").write_text(json.dumps({"lines": done}, indent=2), encoding="utf-8")
    print(f"\nVoiceover ready: {len(done)} of {len(lines)} lines.")


main()
