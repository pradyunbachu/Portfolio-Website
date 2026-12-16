# Portfolio release evals

Run `npm run eval` before shipping. It exercises the site without a microphone, a running backend, API keys or model charges. Any failed check exits nonzero.

## First run

Use Node 22 and Python 3.12. From the repository root on macOS or Linux, install the project dependencies once.

```sh
npm ci
uv venv --python 3.12 .venv
uv pip install -r voice/requirements.txt
npm run eval
```

If you already have the voice environment, keep it. The runner uses `EVAL_PYTHON`, then `.venv`, then `python3`. It refreshes the ignored `voice/portfolio.json` from the public portfolio. Production builds use temporary directories and leave `dist` alone.

## Which command to run

| Command | When | What it checks |
| --- | --- | --- |
| `npm test` | While editing | Navigation, React UI, scoring rules, assets and both frontend builds |
| `npm run eval` | Every PR and before publishing | All of the above, public context export, backend turn handling and audio probe tests |
| `npm run eval:live` | After Pages deploys | Public page, script, CSS, images, icons, voice bundle, endpoint availability and allowed site origin. No call |
| `npm run eval:voice` | Optional production sign-off | Live checks, then a single synthetic conversation through the production Pipecat service. **Uses Deepgram credits** |

The three eval commands write their latest results to `.eval-results/{offline,live,voice}.json`. Inspect the failing test or turn in the terminal first. Reports record check results and timings. Voice reports include expected and actual destinations, first audio latency after final transcription, and reasons for failures. They omit raw audio and conversation text.

The live checks target [pradyunbachu.com](https://pradyunbachu.com). Set `EXPECTED_ENTRY` to the deployed script path to detect a stale release. The Pages workflow supplies this automatically. An explicitly empty `VITE_VOICE_URL` describes a release with Visi disabled. The spoken probe is for the production voice endpoint only.

## What the suite exercises

- The simulated React UI uses the real components, voice session callbacks and router. It replaces the Pipecat client, avatar renderer, media devices and native dialog behavior. Checks cover partial speech, exactly one navigation per turn, manual project opens, dialog dismissal, tab visibility, uninterrupted calls, failed startup, late events and microphone cleanup.
- The shared [conversation](turns.json) starts with Voxal, asks about programming languages and visits all six destinations. It switches back to an explicit project, closes a dialog, asks a follow-up, then hangs up. Offline replies deliberately mention distracting projects.
- The optional probe synthesizes the prompts on your computer. It needs the Samantha voice on macOS or `espeak-ng` and `ffmpeg` on Linux. It sends only generated audio. There is no recording of the room. One lost socket, missing turn, unexpected destination, silent response or failed content check fails the run. The end command needs no spoken reply.
- The probe scores final transcripts and answer segments through the router in this checkout. Run it from the published revision. It checks text and audio signal, not pronunciation. A real device check still covers microphone permissions, actual playback, native Escape behavior, visual layout and touch targets.

## Adding a regression

Add a turn to [turns.json](turns.json) before hang-up. Give it a unique `id`, a synthetic prompt in `say`, a `destination` and an offline `reply`. Optional `heard` simulates a recognition variant offline. For live answers use `all` for required terms, `any` for alternatives and `exclude` for forbidden terms. Matching ignores case and punctuation and uses whole words, so JavaScript cannot satisfy Java. Keep fixtures synthetic and public. Never paste visitor transcripts.

For a router-only edge case such as a negated command, add an example to [the navigation tests](../tests/voiceNavigation.test.js). Run the failing test against the old behavior first. Update expected project order or asset names only when the product change is intentional.

## Automation

The [offline workflow](../.github/workflows/evals.yml) runs on PRs and can be run manually. The [Pages workflow](../.github/workflows/deploy.yml) requires it before building. After deployment, it retries the public checks for CDN propagation and uploads the result. A post-deploy failure flags a site that is already published. It does not roll back a release. The separate Vercel service still has its own deployment process. Neither workflow starts a billed voice session.

## Hang-up recognition

The offline suite replays [shared commands and near misses](../tests/hangup.json) against the browser and server. It also checks that a final “Endicol” ends the session once while a partial transcript, a negation or Visi saying the command leaves it open.

For a paid recognition comparison on macOS, use the Samantha, Daniel and Aman voices and a locally configured Deepgram API key. From the repo root run

```sh
node voice/export.mjs
.venv/bin/python -m evals.hangup --live
```

This generates 36 speech clips and sends each to Flux twice, with and without the hang-up hints. Each clip gets an isolated stream with trailing silence. Both sets use the current browser command rule. The run reports missed commands, unwanted disconnects and missing transcripts. Any of those outcomes in the hinted set fails the check. The JSON in `.eval-results/hangup.json` contains generated prompts and their synthetic transcripts. Replay the scoring offline with `.venv/bin/python -m evals.hangup --score`.

This measures recognition on isolated synthetic clips. Test real-time turn handling, WebSocket closure and microphone release separately in a browser. Neither paid probe runs in CI.
