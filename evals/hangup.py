"""Opt-in paid Flux comparison. Only sends synthesized commands, never microphone audio."""
import asyncio
import json
import sys
import tempfile
from pathlib import Path
from urllib.parse import urlencode

from dotenv import load_dotenv
from websockets.asyncio.client import connect

from evals.voice import RATE, synthesize

# Repeat the original failure at three speeds, then check other commands and near misses.
CASES = [
    ("End the call.", 125, True),
    ("End the call.", None, True),
    ("End the call.", 215, True),
    ("Could you please end the call?", 180, True),
    ("Hang up.", 170, True),
    ("Stop listening.", 190, True),
    ("Don't end the call.", 215, False),
    ("Please don't hang up.", 180, False),
    ("How do I end the call?", 175, False),
    ("Stop.", 150, False),
    ("Close the project.", 155, False),
    ("What did he build at Deepgram?", 175, False),
]
SPEAKERS = ["Samantha", "Daniel", "Aman"]


async def transcribe(clip, terms, api_key):
    params = urlencode(dict(model="flux-general-en", encoding="linear16", sample_rate=RATE,
                            eot_threshold=0.8, eot_timeout_ms=2500, keyterm=terms), doseq=True)
    async with asyncio.timeout(20), connect(
        "wss://api.deepgram.com/v2/listen?" + params,
        additional_headers={"Authorization": "Token " + api_key}, close_timeout=2,
    ) as socket:
        if json.loads(await socket.recv())["type"] != "Connected":
            raise RuntimeError("Flux did not confirm the connection")
        # Include trailing silence so Flux detects turn boundaries on its own.
        data = bytes(9600) + clip + bytes(3 * RATE * 2)
        size = RATE * 2 // 25  # 40 ms of signed mono PCM16
        for offset in range(0, len(data), size):
            await socket.send(data[offset:offset + size])
        await socket.send('{"type":"CloseStream"}')
        finals = []
        async for message in socket:
            event = json.loads(message)
            if event["type"] == "Error":
                raise RuntimeError("Flux rejected a clip")
            if event.get("event") == "EndOfTurn":
                scores = [w["confidence"] for w in event.get("words", [])]
                if scores and sum(scores) / len(scores) > 0.5:
                    finals.append(event["transcript"])
        return finals


def score(rows):
    # The exported pattern is also the browser's actual hang-up rule. Keep it
    # fixed across the two arms to measure the effect of the Flux hints alone.
    from voice.server import END_CALL, normalize
    if len(rows) != len(SPEAKERS) * len(CASES):
        raise SystemExit("Incomplete hang-up comparison")
    positives = sum(row["expected"] for row in rows)
    for arm in ("baseline", "boosted"):
        hits = false_ends = missing = 0
        for row in rows:
            transcripts = row[arm]
            ended = any(END_CALL.fullmatch(normalize(text)) for text in transcripts)
            if not transcripts:
                missing += 1
            if row["expected"]:
                hits += int(ended)
            elif ended:
                false_ends += 1
        print(f"{arm}: {hits}/{positives} commands, {false_ends}/{len(rows) - positives} "
              f"unwanted hang-ups, {missing} missing transcripts")
        if arm == "boosted" and (false_ends or missing or hits < positives):
            raise SystemExit("Review missed commands or unexpected results in .eval-results/hangup.json")


async def main():
    output = Path(".eval-results/hangup.json")
    if sys.argv[1:] == ["--score"]:
        return score(json.loads(output.read_text()))
    if sys.argv[1:] != ["--live"]:
        raise SystemExit("Use --live for paid Flux testing or --score for a saved report.")
    if sys.platform != "darwin":
        raise SystemExit("This voice matrix needs macOS Samantha, Daniel and Aman.")
    load_dotenv(".env")
    from voice.server import API_KEY, HANGUP_HINTS, keyterms
    if not API_KEY:
        raise SystemExit("Set DEEPGRAM_API_KEY to run the paid transcription check.")
    rows = []
    with tempfile.TemporaryDirectory() as directory:
        for speaker in SPEAKERS:
            for index, (phrase, rate, expected) in enumerate(CASES):
                turn = {"id": f"{speaker}-{index}", "say": phrase}
                clip = synthesize(turn, Path(directory), speaker=speaker, rate=rate)
                baseline, boosted = await asyncio.gather(
                    transcribe(clip, keyterms, API_KEY),
                    transcribe(clip, keyterms + HANGUP_HINTS, API_KEY),
                )
                row = dict(speaker=speaker, rate=rate, phrase=phrase, expected=expected,
                           baseline=baseline, boosted=boosted)
                print(json.dumps(row), flush=True)
                rows.append(row)
    output.parent.mkdir(exist_ok=True)
    output.write_text(json.dumps(rows, indent=2) + "\n")
    score(rows)


if __name__ == "__main__":
    asyncio.run(main())
