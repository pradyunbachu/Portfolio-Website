"""Opt-in production probe. Only generated WAVs are sent. Never open a microphone."""
import asyncio
import json
import shutil
import subprocess
import sys
import tempfile
import time
import wave
from array import array
from contextlib import suppress
from pathlib import Path

from pipecat.frames.protobufs.frames_pb2 import Frame
from websockets.asyncio.client import connect

TURNS = json.loads(Path(__file__).with_name("turns.json").read_text())
RATE = 16000
CHUNK = 1024  # 32 ms of mono PCM16


def synthesize(turn, directory, *, speaker="Samantha", rate=None):
    path = directory / (turn["id"] + ".wav")
    if sys.platform == "darwin":
        speed = ["-r", str(rate)] if rate else []
        cmd = ["say", "-v", speaker, *speed, "-o", str(path), "--data-format=LEI16@16000", turn["say"]]
    elif shutil.which("espeak-ng") and shutil.which("ffmpeg"):
        source = path.with_suffix(".source.wav")
        subprocess.run(["espeak-ng", "-w", str(source), turn["say"]], check=True, timeout=20)
        cmd = ["ffmpeg", "-loglevel", "error", "-i", str(source), "-ar", str(RATE), "-ac", "1", str(path)]
    else:
        raise RuntimeError("Install espeak-ng and ffmpeg, or use macOS with the Samantha voice")
    subprocess.run(cmd, check=True, timeout=20)
    with wave.open(str(path), "rb") as wav:
        if (wav.getframerate(), wav.getnchannels(), wav.getsampwidth()) != (RATE, 1, 2):
            raise RuntimeError("Expected mono 16 kHz PCM16")
        data = wav.readframes(wav.getnframes())
        if not any(data):
            raise RuntimeError("Speech synthesis produced empty audio")
        return data


async def stream(socket, data):
    start = time.monotonic()
    data = bytes(9600) + data
    offset = 0
    while True:
        frame = Frame()
        frame.audio.audio = data[offset:offset + CHUNK].ljust(CHUNK, b"\0")
        frame.audio.sample_rate = RATE
        frame.audio.num_channels = 1
        await socket.send(frame.SerializeToString())
        offset += CHUNK
        await asyncio.sleep(max(0, start + offset / (RATE * 2) - time.monotonic()))


async def receive(socket):
    frame = Frame.FromString(await socket.recv())
    if frame.HasField("audio"):
        return "audio", frame.audio.audio
    if frame.HasField("message"):
        message = json.loads(frame.message.data)
        if message["type"] == "error":
            raise RuntimeError("Voice service returned an error")
        return message["type"], message.get("data") or {}
    return None, None


async def exchange(socket, turn, data):
    sender = asyncio.create_task(stream(socket, data))
    result = {"id": turn["id"], "replies": [], "audio": False}
    try:
        while True:
            kind, payload = await receive(socket)
            if kind == "user-input" and payload.get("final") and payload.get("input_type") == "transcription":
                if "transcript" in result:
                    raise RuntimeError("Multiple final transcriptions in a single turn")
                result["transcript"] = payload["text"]
                final = time.monotonic()
                if turn["destination"] == "end":
                    return result
            if "transcript" not in result:
                continue
            if kind == "bot-output" and payload.get("spoken_status") in (None, "new"):
                result["replies"].append(payload["text"])
            if kind == "audio" and not result["audio"]:
                if any(abs(sample) > 100 for sample in array("h", payload)):
                    result.update(audio=True, firstAudioMs=round((time.monotonic() - final) * 1000))
            if kind == "bot-stopped-speaking":
                return result
    finally:
        sender.cancel()
        with suppress(asyncio.CancelledError):
            await sender


async def run():
    with tempfile.TemporaryDirectory() as directory:
        clips = [synthesize(turn, Path(directory)) for turn in TURNS]
    # A lost socket fails the run. Reconnecting would hide continuity problems.
    async with asyncio.timeout(240), connect(
        "wss://pradyun-voice.vercel.app/voice", origin="https://pradyunbachu.com",
        open_timeout=20, close_timeout=3,
    ) as socket:
        frame = Frame()
        frame.message.data = json.dumps({
            "label": "rtvi-ai", "type": "client-ready", "id": "release-eval",
            "data": {"version": "2.4.0", "about": {"library": "portfolio-eval"}},
        })
        await socket.send(frame.SerializeToString())
        async with asyncio.timeout(20):
            while (await receive(socket))[0] != "bot-ready":
                pass
        for turn, data in zip(TURNS, clips, strict=True):
            print("Testing", turn["id"], file=sys.stderr)
            async with asyncio.timeout(35):
                result = await exchange(socket, turn, data)
            # Piped directly to the scorer. Reports exclude audio and transcripts.
            print(json.dumps(result), flush=True)


if __name__ == "__main__":
    asyncio.run(run())
