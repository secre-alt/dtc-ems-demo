"""Offline checks: delivery directions, cache invalidation, and interrupted generation."""
import importlib.util
import io
import json
import os
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock, patch

sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location("voiceover", Path(__file__).with_name("generate-voiceover.py"))
voiceover = importlib.util.module_from_spec(spec)
spec.loader.exec_module(voiceover)


class VoiceoverCheck(unittest.TestCase):
    def test_directions_and_resume(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            config_path = root / "voiceover.json"
            out = root / "audio"
            manifest = out / "voiceover.json"
            config = {
                "voiceId": "test-voice", "model": "eleven_v4",
                "directions": {"steps.": "[light Filipino accent] [conversational]"},
                "lines": {"flow.intro": "First, sign in.", "steps.title": "Let's walk through it."},
            }
            convert = Mock(return_value=[b"test audio"])
            client = SimpleNamespace(text_to_speech=SimpleNamespace(convert=convert))
            sdk = SimpleNamespace(ElevenLabs=Mock(return_value=client))
            with (patch.dict(voiceover.main.__globals__, ROOT=root, CONFIG=config_path, OUT=out, MANIFEST=manifest),
                  patch.dict(os.environ, ELEVENLABS_API_KEY="offline-test"),
                  patch.dict(sys.modules, {"elevenlabs.client": sdk}),
                  redirect_stdout(io.StringIO())):
                def generate():
                    config_path.write_text(json.dumps(config), encoding="utf8")
                    voiceover.main()

                generate()
                self.assertEqual(convert.call_count, 2)
                self.assertEqual(convert.call_args_list[0].kwargs["text"], config["lines"]["flow.intro"])
                self.assertEqual(convert.call_args_list[1].kwargs["text"],
                                 config["directions"]["steps."] + " " + config["lines"]["steps.title"])
                saved = json.loads(manifest.read_text())["lines"]
                self.assertEqual(saved["steps.title"]["text"], config["lines"]["steps.title"])
                generate()
                self.assertEqual(convert.call_count, 2, "Matching clips should be reused")

                config["directions"]["steps."] = "[relaxed pace]"
                generate()
                self.assertEqual(convert.call_count, 3, "Only the directed clip should regenerate")
                config.pop("directions")
                generate()
                self.assertEqual(convert.call_count, 4, "Removing a direction must also regenerate")
                saved = json.loads(manifest.read_text())
                self.assertNotIn("direction", saved["lines"]["steps.title"])

                config["lines"]["flow.intro"] = "Start by signing in."
                convert.side_effect = RuntimeError("offline failure")
                before_audio = (out / "flow.intro.mp3").read_bytes()
                with self.assertRaises(SystemExit):
                    generate()
                self.assertEqual(json.loads(manifest.read_text()), saved, "Failure must preserve existing clips")
                self.assertEqual((out / "flow.intro.mp3").read_bytes(), before_audio)

                convert.side_effect = None
                config["voices"] = {"steps.": "girl-voice"}
                generate()
                self.assertEqual(convert.call_args_list[-1].kwargs["voice_id"], "girl-voice")
                self.assertEqual(json.loads(manifest.read_text())["lines"]["steps.title"]["voice"], "girl-voice")
                calls = convert.call_count
                generate()
                self.assertEqual(convert.call_count, calls, "Per-section voices should be cached")
                config.pop("voices")
                generate()
                self.assertEqual(convert.call_count, calls + 1, "Removing an override must regenerate its clip")
                self.assertEqual(convert.call_args.kwargs["voice_id"], "test-voice")


if __name__ == "__main__":
    unittest.main(argv=[sys.argv[0]])
