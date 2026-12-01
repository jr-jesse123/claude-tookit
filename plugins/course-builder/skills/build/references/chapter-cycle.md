# The chapter cycle

Five steps per chapter, in order, without skipping. With no human review during
production, step 3 is what holds the quality.

| Step | Produces |
|---|---|
| 1. Probe | the `probe` list of the chapter file (rendered to `c<N>-probe.md`): every fact found, with its source (dossier line, `file:line` at the deployed ref, capture with its trace id), and every deviation from `PLAN.md` |
| 2. Spec and script | the chapter file `m<N>/c<N>.chapter.mjs`: sections, narration blocks, claims, index entry (shape: `examples/m1/c1.chapter.mjs`) |
| 3. Verification, **before audio** | every statement of the page and of the narration is a claim with a source reopened now; `node tools/build.mjs m<N>/c<N> --check` passes; then the clean-context verifier (below) |
| 4. Production | shots, `node tools/build.mjs m<N>/c<N>` (HTML, verify, script, probe, spec, pin), narration if on (`--synth`, then `--audio`), diagram check (`--svgcheck`) |
| 5. Close | `node tools/build.mjs --index`, the Status line in `README.md`, one commit |

## Step 1. Probe

Reconfirm every bullet of the chapter's "O que ensinar" in `PLAN.md`:
- code: `git -C <repo> fetch`, then `git show <ref>:<file>` and
  `git grep -n <term> <ref> -- <path>`;
- screen: a capture in the test environment (`capture.md`);
- spec: read it, and say whether the code implements it.
When the code contradicts the plan, the code wins; write the deviation in
`probe`. When a plan item is impossible (no data, forbidden write, missing
screen), teach what exists and make the gap an open question.

## Step 2. The chapter, fixed structure

1. **Objetivo**: one sentence, "ao final você consegue X".
2. **Vocabulário**: 3 to 5 terms; acronyms with the full form.
3. **Por que o negócio precisa disso**: 2 or 3 sentences of business rule, before any screen.
4. **Passo a passo na tela**: numbered screenshots with marks; each says what to
   click and what the field means.
5. **O que acontece por baixo**: 5.1 ER diagram of the chapter's entities
   grouped by the service that owns the data; 5.2 service view (screen → call →
   service → store) with a numbered call table; 5.3 sequence only when the
   chapter teaches a flow in time. One edge, one source. An unverified edge is
   dashed orange and labelled as a question.
6. **Como isso quebra**: the common user error, how the bug looks in a ticket,
   and spec-vs-code conflicts.
7. **Verificação**: 2 or 3 recall questions with hidden answers, and one task
   to do in the test environment (read-only, or on course entities).
8. **Fontes**: dossier lines, spec ids, `file:line`, captures.

Section headings are in the course language; the builder renders them (kit
`tools/build.mjs`, `renderChapter`). The section titles are currently in
Portuguese (see `EVOLUTION.md`).

Narration **complements** the screen, it never reads it out loud. Write numbers
and acronyms the way a synthesizer should say them ("vinte e cinco por cento",
"H U T").

## Step 3. Claims

Each claim in `claims` is one statement of the page or the narration, with one
source the builder can reopen:

| Source | Shape | What the builder checks |
|---|---|---|
| code | `code: code(repo, file, a, b, contains)` or a course shorthand | the text is in lines a..b of the file at the configured ref (omit a, b to search the whole file) |
| knowledge base | `...note(name, contains)` | the note exists and contains the text |
| dossier | `...dossier(file, contains)` | the dossier file contains the text |
| capture | `...shot(file, what was looked at)` | the file exists; the second argument says what was checked in it |
| other | `reopened: 'how it was reopened'` | nothing; a human-readable proof |

Plus `verdict` (`confirmado` by default, `corrigido`, `virou pergunta aberta`)
and `fix` (what changed). The builder also resolves every `File.ext:123` cited
inside `<code>` in the page against the repos and fails on a citation that no
longer exists.

Then run the **clean-context verifier** (agent `course-builder:course-claim-verifier`): give it
the chapter file and the course folder, nothing else. It reopens each source,
reads the page as a learner would, and reports claims that pass the mechanical
check but do not support the sentence (the text is there but means something
else), statements with no claim at all, and inference presented as fact. Fix
and re-run until it reports nothing blocking.

## Step 4. Production

- Shots: `capture.md`. Name them `c<N>-<NN>-<what>.png` under `m<N>/shots/`.
- `node tools/build.mjs m<N>/c<N>` writes the HTML and the side files, and pins
  the verification (`c<N>.verified.json`: date and commit of each repo). A later
  rebuild keeps the pin and reports drift; change `verifiedAt` only after
  verifying again.
- Narration: `--synth` writes a resumable browser script (6 blocks per run) for
  the local TTS page; run it until no block is missing; then `--audio`.
- `--svgcheck` writes a browser script that reports overlapping or clipped text
  in every diagram and screenshots each one; fix until it reports nothing,
  look at the screenshots, then delete `tmp-svgcheck/`.

## Step 5. The index entry

`index` in the chapter file feeds `INDEX.md`, which reading-plan tools search
by ticket words. Fields: `prereq`, `conceitos` (glossary or note titles),
`telas` (name and route), `endpoints`, `codigo` (files, no lines), `tickets`,
`busca` (words a ticket about this would contain, in the tracker's language),
`abertas` (open questions, one line each).
