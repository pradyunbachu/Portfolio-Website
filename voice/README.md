---
title: Portfolio voice guide
sdk: docker
app_port: 7860
---

# Portfolio voice guide

The React site opens a Pipecat WebSocket session with Flux STT, Think Fast and Flux TTS (Cliff).
Click the corner character once to start. The indicator shows when the mic is on.
Say “stop” to interrupt a reply while staying connected. Say “end the call” or tap Ink again to disconnect.
The microphone stays active when switching tabs and navigating project details.
“Hang up” and “stop listening” also disconnect. If a command is unclear, tap Visi to end the call.
Run `node voice/export.mjs` after changing the browser command grammar so the backend shares it.
“Show me the grocery app” opens Voxal. “Close it” closes the project only.
“Go to skills” scrolls the page. Only final speech triggers these actions.
Deepgram processes audio, questions and public portfolio context. Usage can incur charges.

## Local development

From the portfolio root, install Node dependencies with `npm ci`, then run

```sh
uv venv --python 3.12 .venv
uv pip install -r voice/requirements.txt
npm run voice
```

Set `DEEPGRAM_API_KEY` in the root `.env` before starting the server.
Run `npm run dev` in a second terminal and open http://localhost:4000.
Restart the voice server after changing public portfolio content. It refreshes
`voice/portfolio.json` from `src/data/content.js` before starting.
Try asking about Lotus, interrupt with a follow-up, then end the session.
The local status endpoint is http://127.0.0.1:7860/voice.

## Vercel

The backend runs independently of GitHub Pages. Run `npm run voice:prepare`
to refresh the isolated deployment folder before deploying from `.voice-vercel`.
Production uses Vercel’s sensitive `DEEPGRAM_API_KEY` and the comma-separated
`VOICE_ORIGINS`. The Pages build reads the public `VITE_VOICE_URL` variable.
Check the status at https://pradyun-voice.vercel.app/voice.
Run `.venv/bin/python -m unittest voice.test_turns` after generating portfolio data.

## Hugging Face Docker Space

1. Run `node voice/export.mjs` from the portfolio root. Copy only this README,
   Dockerfile, requirements.txt, server.py and generated portfolio.json to the
   root of a Docker Space. The JSON is intentionally ignored by the site repo.
2. In Space settings, add `DEEPGRAM_API_KEY` as a secret. Set `VOICE_ORIGINS`
   to the exact site origin, for example `https://pradyunbachu.com`.
   Separate additional origins with commas and omit trailing slashes.
3. Check that `https://<space-host>/voice` returns available. Set the portfolio
   GitHub Actions repository variable `VITE_VOICE_URL` to that HTTPS URL,
   then run the Pages deployment. Leave the variable unset to hide the launcher.
4. Check that the deployed site connects, receives a spoken reply and disconnects.
   Refresh the Space JSON when the site content changes.

The server allows three concurrent connections per process. The browser renews the
connection before Vercel’s five-minute limit. Renewal can briefly interrupt audio and
starts a fresh model conversation. The browser retains the last navigation topic. These limits and browser origin checks do not cap
billing or authenticate visitors. Before public launch, set a spending limit or
use prepaid credits without automatic top-ups and add rate limiting at the host.
Free Spaces may need time to wake after inactivity.
