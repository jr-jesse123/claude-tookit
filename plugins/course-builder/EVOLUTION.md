# What is proven, what is not, and where it should go

Version 0.1.0 comes from one course: 28 chapters on a broadcast-sales product
(.NET back end, React front end, a shared test environment), built in about two
weeks, mostly by one unattended run. It is not generic yet. This file lists what
that course proved, what this plugin adds without proof, and the next steps.

## Proven by the first course

- **The five-step chapter cycle** with verification before audio. All the serious
  errors of the first chapter were content errors (a spec rule taught as screen
  behaviour, the wrong screen assumed, an explanation that did not hold); a check
  that reopens the source of every sentence catches all three.
- **The mechanical claim check** (`tools/build.mjs`): code ranges, note text,
  capture files, and `file:line` citations inside the page. In the last 27
  chapters it passed 382 claims before any audio was made.
- **Spec is intent, not behaviour.** Several spec pages disagreed with the code;
  the chapters said so instead of teaching the spec.
- **Open questions as content.** Every chapter has some; the learner reads them
  as the frontier of what is known.
- **The model chapter, then no stops.** Chapter 1 was reviewed by the user, its
  lessons became rules in `PLAN.md`, and the remaining chapters were produced
  without review.
- **The ticket index** (`INDEX.md`): a reading-plan skill searches it by ticket
  words to say what to read before a ticket.
- **One producer.** Two agents writing at once broke captures; pausing one fixed it.

## Added in 0.1.0, not proven

- **The dossier as day-one knowledge base** (`references/recon-dossier.md`). The
  first course had weeks of notes before it started; the dossier is designed
  from what those notes provided, but no course has been built from a dossier.
- **The interviews** (`references/interviews.md`) were done ad hoc in the first
  course; their scripts are new.
- **The clean-context verifier** (`agents/course-claim-verifier.md`). In the first
  course the producer verified its own claims.
- **Capture strategies for products without a web UI** (`references/capture.md`):
  API-only and code-only chapters were never built.
- **The thin first pass** (one flow in 5 to 8 chapters) for day one.
- **Pinned verification** (`c<N>.verified.json`). In the first course a rebuild
  rewrote the header commits while keeping the old date, which would have
  claimed a verification that never happened; the course avoided rebuilds
  instead. The kit now pins them. Tested on one real chapter and one example.

## Known limits of the kit

- **Portuguese is built in.** Section titles, labels and generated file text are
  in Portuguese (`renderChapter`, `verifyMd`, `nav.mjs`). Next: a `labels` map
  in `course.config.mjs`.
- **The chapter structure is fixed** (eight sections). A code-only or API-only
  chapter has to bend section 4. Next: optional sections.
- **Narration is Piper in the browser**, driven through a browser tool, 6 blocks
  per run. It works, but it is slow and needs a page and a model download.
  Next: a pluggable engine (a CLI TTS, or none).
- **Diagram layout is simple.** One column of entities per band, side lanes for
  non-adjacent relations. Large models need splitting by hand; `--svgcheck` is
  the safety net. A cardinality bug in 0.0 (the two ends swapped when the
  `from` entity sat below the `to` entity) is fixed here; courses built with the
  old builder still show it.
- **Claim checks are textual.** `contains` proves the text is in the range, not
  that it means what the sentence says; the verifier agent covers that, unproven.
- **Git only.** Repos must be local clones with the deployed ref fetched.

## Next steps, in order

1. Build a second course on a different product, from zero, with this plugin as
   is; record every place the method bent.
2. Fold the lessons back: labels map, optional sections, the dossier template
   adjusted to what the second course actually needed.
3. Make narration optional at the engine level.
4. A reading-plan skill bundled here (ticket, PR, page or concept to an ordered
   list of chapters, notes and code), reading `INDEX.md`.
5. A refresh mode: re-run `--check` on every chapter after the product moves,
   list the chapters with drift or failures, and re-verify only those.
