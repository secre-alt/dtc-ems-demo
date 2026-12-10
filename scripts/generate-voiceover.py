# Makes PromoDemoV2's voiceover with ElevenLabs.
#
#   pip install elevenlabs
#   set ELEVENLABS_API_KEY in this terminal, then:
#   python scripts/generate-voiceover.py
#
# The words, voice and model are in src/config/voiceover.json. The lines sent
# to ElevenLabs are only the ones in that file. A line is made again only when
# its words, delivery direction, voice or model change, which saves credits.
import json
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# "python scripts/generate-voiceover.py defense" makes the defense video's
# voiceover instead, from src/config/defense-voiceover.json.
SET = sys.argv[1] if len(sys.argv) > 1 else None
CONFIG = ROOT / f"src/config/{SET + '-' if SET else ''}voiceover.json"
OUT = ROOT / f"public/assets/{SET + '-' if SET else ''}voiceover"
MANIFEST = OUT / "voiceover.json"
# Constant bit rate, so a file's size gives its length.
FORMAT = "mp3_44100_128"
BYTES_PER_SECOND = 128000 / 8


def main():
    key = (os.environ.get("ELEVENLABS_API_KEY") or "").strip().strip("\"'")
    if not key:
        sys.exit("Set ELEVENLABS_API_KEY in this terminal first. See README.md.")
    try:
        from elevenlabs.client import ElevenLabs
    except ImportError:
        sys.exit("The ElevenLabs library is missing. Run: pip install elevenlabs")

    if not CONFIG.exists():
        sys.exit(f"No {CONFIG.relative_to(ROOT)}. Use no name, defense, or demos")
    config = json.loads(CONFIG.read_text(encoding="utf-8-sig"))
    voice, model = config["voiceId"], config["model"]
    OUT.mkdir(parents=True, exist_ok=True)
    old = {}
    if MANIFEST.exists():
        old = json.loads(MANIFEST.read_text(encoding="utf-8"))["lines"]
    client = ElevenLabs(api_key=key)
    # Keep playable clips in the manifest if regeneration stops partway through.
    done = {name: old[name] for name in config["lines"] if name in old}

    def save():
        MANIFEST.write_text(json.dumps({"lines": done}, indent=2), encoding="utf-8")

    for name, text in config["lines"].items():
        voice = next((value for prefix, value in config.get("voices", {}).items()
                      if name.startswith(prefix)), config["voiceId"])
        file = f"{name}.mp3"
        made = {"text": text, "voice": voice, "model": model}
        direction = next((value for prefix, value in config.get("directions", {}).items()
                          if name.startswith(prefix)), "")
        if direction:
            made["direction"] = direction
        before = old.get(name)
        if (before and all(before.get(k) == v for k, v in made.items())
                and before.get("direction", "") == direction and (OUT / file).exists()):
            done[name] = before
            continue
        print(f"Speaking: {name}")
        try:
            audio = b"".join(
                client.text_to_speech.convert(
                    text=f"{direction} {text}" if direction else text,
                    voice_id=voice, model_id=model, output_format=FORMAT
                )
            )
        except Exception as error:
            save()
            # Only the status and message, never the request and its key.
            status = getattr(error, "status_code", "")
            detail = getattr(error, "body", None) or type(error).__name__
            sys.exit(f"ElevenLabs refused \"{name}\" {status}: {str(detail)[:400]}")
        (OUT / file).write_bytes(audio)
        done[name] = {**made, "file": file, "seconds": round(len(audio) / BYTES_PER_SECOND, 2)}
        # A clip far longer than its words need probably repeats a phrase.
        words = max(1, len(text.split()))
        if done[name]["seconds"] / words > 0.75:
            print(f"  Warning: {name} is {done[name]['seconds']}s for {words} words. Listen for a repeated phrase and run again to remake it.")
        save()
    save()
    print(f"Voiceover ready: {len(done)} lines in {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
