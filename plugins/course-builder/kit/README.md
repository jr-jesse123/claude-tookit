# Course kit

The build tools of a course. Copy this folder as the course folder, then configure.

```
cp -r <plugin>/kit <course dir>
cd <course dir>
# edit course.config.mjs (repos, refs, environment, modules, language, narration)
# edit shorthands.mjs (one helper per repo or long folder that chapters cite)
node tools/init.mjs              # renders scripts/ from scripts-templates/, creates dossier/
```

With narration on: `npm ci --ignore-scripts` in `tts/` (the flag skips an
`onnxruntime-node` install script that downloads a CUDA build the browser does
not use), then `node tts/serve.mjs`. The voice models are downloaded by the
browser from `huggingface.co` on first use. Smoke test: run `scripts/tts-smoke.js`
through the browser tool.

Requirements: Node 20 or later, git, ffmpeg and ffprobe (narration only), and a
browser automation tool that can run a script file (Playwright MCP).

## Commands (in the course folder)

| Command | Does |
|---|---|
| `node tools/build.mjs m1/c1 --check` | claim and citation checks only; reports drift against the pin |
| `node tools/build.mjs m1/c1` | checks, then writes `c1.html`, `c1-verify.md`, `c1-roteiro.md`, `c1-probe.md`, `c1-spec.md`, the pin `c1.verified.json`, and the navigation |
| `node tools/build.mjs m1/c1 --synth` | writes `scripts/synth-m1-c1.js` (resumable, 6 blocks per run) |
| `node tools/build.mjs m1/c1 --audio` | joins the block WAVs into `audio/c1-completo.mp3` |
| `node tools/build.mjs m1/c1 --svgcheck` | writes `scripts/check-svg-m1-c1.js` (overlap check and shots of each diagram) |
| `node tools/build.mjs --index` | rewrites `INDEX.md` from all chapter files |
| `node tools/nav.mjs` | rewrites `index.html` and the navigation bars without rebuilding chapters |
| `node serve-course.mjs` | serves the course on loopback (`PORT=<n>` to override) |

## Files

| File | What |
|---|---|
| `course.config.mjs` | every course-specific value |
| `shorthands.mjs` | the course's claim helpers, re-exported by `tools/h.mjs` |
| `tools/h-core.mjs` | `code`, `at`, `note`, `dossier`, `shot`, `MODULES`, `OF` |
| `tools/build.mjs` | checker and renderer |
| `tools/diagrams.mjs` | ER, service-view and sequence SVG with automatic layout |
| `tools/nav.mjs` | index page with search, previous/next bars |
| `template/chapter.css` | the chapter style |
| `scripts-templates/` | browser scripts with placeholders, rendered by `tools/init.mjs` |
| `tts/` | the local narration page (`piper-tts-web`) and its server |

A chapter file's shape is in `../examples/m1/c1.chapter.mjs`.
