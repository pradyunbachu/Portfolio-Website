"""Cross-check the shared conversation against the server and the probe itself."""
import json
import unittest
from pathlib import Path
from unittest.mock import AsyncMock

from pipecat.frames.protobufs.frames_pb2 import Frame

from evals.voice import TURNS, exchange
from voice.server import facts_for, in_scope


def message(kind, **data):
    frame = Frame()
    frame.message.data = json.dumps({"type": kind, "data": data})
    return frame.SerializeToString()


class ReleaseTests(unittest.IsolatedAsyncioTestCase):
    def test_server_accepts_every_spoken_turn_except_local_hang_up(self):
        for index, turn in enumerate(TURNS):
            with self.subTest(turn=turn["id"]):
                for question in {turn["say"], turn.get("heard", turn["say"])}:
                    self.assertEqual(in_scope(question, has_context=index > 0), turn["destination"] != "end")

    def test_languages_after_voxal_use_only_skills(self):
        for turn in TURNS:
            if turn["destination"] == "skills":
                self.assertEqual(set(json.loads(facts_for(turn["say"]))), {"skills"})

    def test_export_contains_public_facts_without_contact_or_media_fields(self):
        data = json.loads(Path("voice/portfolio.json").read_text())
        self.assertEqual(set(data), {"about", "experience", "skills", "projects", "sections", "endCallPattern"})
        for project in data["projects"]:
            self.assertTrue(project["keywords"])
            self.assertFalse({"links", "cover", "images"} & project.keys())

    async def test_probe_ignores_partials_and_detects_silent_pcm(self):
        for sample, audible in [(bytes(2), False), (bytes([255, 8]), True)]:
            socket = AsyncMock()
            audio = Frame()
            audio.audio.audio = sample * 100
            socket.recv.side_effect = [
                message("user-input", text="Open Voxal", final=False, input_type="transcription"),
                message("user-input", text="Show skills", final=True, input_type="transcription"),
                message("bot-output", text="Python", spoken_status="new"),
                audio.SerializeToString(),
                message("bot-stopped-speaking"),
            ]
            result = await exchange(socket, {"id": "skills", "destination": "skills"}, b"")
            self.assertEqual(result["transcript"], "Show skills")
            self.assertEqual(result["replies"], ["Python"])
            self.assertEqual(result["audio"], audible)
