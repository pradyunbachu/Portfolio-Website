# Portfolio Website

Pradyun’s portfolio uses React and Vite with an optional [Visi voice service](voice/README.md).

## Release checks

Run `npm run eval` before shipping and `npm run eval:live` after deployment. See the [release eval guide](evals/README.md) for setup, regression cases and the optional paid speech probe.

## Getting Started

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

This will start the development server at `http://localhost:4000`

### Build

```bash
npm run build
```

### Preview Production Build

```bash
npm run preview
```

## Deployment to GitHub Pages

Pushes to `main` run the offline evals before GitHub Pages publishes to [pradyunbachu.com](https://pradyunbachu.com). The custom domain uses the root base path. The public `VITE_VOICE_URL` repository variable enables Visi during the build. The voice backend deploys separately.
