# Phase 5: the long run

## How to run it

The first course took about two weeks of wall time and one run of more than ten
hours for the last half. An interactive session does not hold that. Run phase 5
as a background task or a workflow whose single step loops over the chapters,
with:
- **the contract**: `PLAN.md` (what each chapter teaches, its sources and traps,
  and the rules learned from the model chapter);
- **the resume point**: the Status section of the course `README.md`, one line
  per delivered chapter and one line `em andamento: M<N> C<N>, passo <n>` for
  the open one; a new session reads it and continues;
- **one commit per chapter** (`course: M<N> C<N> <short title>`), only files of
  the course folder, never pushed by the agent.

## One producer

Only one agent writes the course folder and drives the browser. If the user
starts a second session while the run is going, it must not touch the folder or
the browser; it may read. In the first course two agents wrote at once, and the
shared browser tab produced blank captures and an unexpected navigation; the
fix was to pause one, check the other's progress, and declare a single producer.

## Servers

`node serve-course.mjs` (course, default port 8100; `PORT=<n>` for a second
course) and, with narration, `node tts/serve.mjs` (port 8099). Both bind to
loopback. Start them in the background, record them where the workspace
records machine changes, and stop them at the end.

## When the environment fails

- Network errors: check the workspace's proxy or VPN first; never work around
  a block. Record the host and the flow that needs it.
- Lost authentication (logs, cloud CLI): continue without that source, say in
  each affected chapter that it was not read, and list the chapters in the
  final report so they can be completed later.
- No data for a chapter in the allowed environment: read-only use of another
  environment only if the brief allows it; otherwise code only, marked.

## Rebuilding delivered chapters

Rebuild only when the chapter's content changes. A rebuild keeps the pinned
verification (`c<N>.verified.json`); change `verifiedAt` only after verifying
again. Navigation and the index page are refreshed by `node tools/nav.mjs`
without rebuilding chapters.

## Delivery

- `node tools/nav.mjs` writes `index.html` (search over the index fields) and
  the previous/next bars.
- Optional export: a zip of `index.html`, `INDEX.md`, the chapter pages and
  only the assets they reference (resolve `src`/`href` from each page); check
  the links after extracting it to a temporary folder.
