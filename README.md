# OSINT · Cueframe

[Open the dashboard](https://danfr4nk.github.io/OSINT/) · [Agent workflow](AGENTS.md) · [Decisions](DECISIONS.md) · [Builds](https://github.com/Danfr4nk/OSINT/actions)

Choose **Upload** or drop a single file into the browser. The page processes recordings locally. No server receives your footage. Your saved notes use local browser storage. Reloading clears the active media. Export JSON for the session or CSV for a filtered event list. Keep exports separate from this public repository.

## Review a recording

| Tool | What to expect |
| --- | --- |
| Cluster detection | Inspect nearby facial and acoustic changes. Select a face and change the reference interval to compare measurements. |
| Body language | Open this tab to run the upper-body model. Camera movement affects the results. The selected face and detected body may belong to different people. |
| Speech analyzer | Inspect timing, pitch and quiet intervals. Load SRT or VTT captions to examine word rate and gaps. |
| Handwriting decoder | Crop visible writing, read the current frame or combine nine frames. Verify OCR against the source. |

Measurements can flag moments to check. They cannot establish whether a statement is true.

Use **Scan options** to retry audio or face analysis, reduce the sampling rate or create a temporary H.264 copy. Large files can exceed browser memory, particularly on mobile. A failed initial read keeps the previous clip available.

## Running the Pages build

Use Node 22+, Python 3.10+, curl, Git and Chrome. Set CHROME_BIN if Chrome is outside the Linux default path.

```sh
npm install --ignore-scripts
npm test
npm run build:pages
mkdir -p site
ln -s "$PWD/dist" site/OSINT
python3 -m http.server 8080 --bind 127.0.0.1 --directory site
```

Open http://127.0.0.1:8080/OSINT/ and run `npm run smoke` from a second terminal. For the public release use `SMOKE_URL=https://danfr4nk.github.io/OSINT/ npm run smoke`. The browser test creates a tone and text-only video, tests error recovery and export, and checks for unexpected network requests.

## Deployment and source boundary

The [Pages workflow](.github/workflows/pages.yml) runs tests and the Chrome build check in parallel. Only main can deploy. GitHub Pages serves the application assets, including the local conversion worker, English OCR and vision models. User media is never part of the build.

This edition uses the existing public Cueframe release as a build dependency. [scripts/build.py](scripts/build.py) downloads the compiled engine, styles and dependencies, verifies the engine and pose model checksums, adjusts paths for /OSINT/ and removes automatic sample playback. The [intake UI](src/intake.js), styling, tests, agent scripts and deployment configuration live here. Changes to the underlying analysis engine require the original editable source or a reviewed new engine release. If the upstream assets disappear the existing Pages deployment continues to serve its copy, but rebuilding requires restoring those assets.

## Parallel work

Run `npm run agent -- list` in a clone before starting a task. See [AGENTS.md](AGENTS.md) for exact commands, handoffs and independent review. Each agent needs its own working session and repository access.
