# course-builder

A Claude Code plugin that builds a **verified domain course** about a product
and its codebase, for one learner: what the business needs, what the user sees,
what the code does, where the data lives, and how it breaks.

- **Skill `/course-builder:build`**: interviews the learner, maps the product's
  touchpoints (code, UI, specs, tickets, environments) into a dossier, designs
  the curriculum, produces chapter 1 as the quality model, then the rest
  without stops.
- **Agent `course-claim-verifier`**: re-reads one chapter with a clean context and
  checks that every sentence is supported by its source.
- **Kit** (`kit/`): the chapter builder with mechanical claim checks, SVG
  diagrams (ER, service view, sequence), navigation and a searchable index page,
  a local server, and optional local narration (Piper in the browser).

Each chapter is a static HTML page with marked screenshots, diagrams whose
every edge has a source, a "how it breaks" section, recall questions, and a
header saying when it was verified and against which commits. `INDEX.md` lists
each chapter's concepts, screens, endpoints, files and ticket words, so a
reading-plan tool can say what to study before a ticket.

## Status

0.1.0, extracted from one real course (28 chapters). Read
[`EVOLUTION.md`](EVOLUTION.md) for what is proven and what is not.

## Layout

```
.claude-plugin/plugin.json
skills/build/SKILL.md                 the method, phases and stops
skills/build/references/              interviews, dossier, curriculum, chapter cycle, capture, production
agents/course-claim-verifier.md
kit/                                  copied into each course folder (see kit/README.md)
examples/m1/c1.chapter.mjs            a complete chapter file (fictitious product)
EVOLUTION.md
```

## Requirements

Node 20+, git, a browser automation MCP that runs script files (Playwright MCP)
for captures, and ffmpeg for narration.
