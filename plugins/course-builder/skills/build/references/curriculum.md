# Phase 3: the curriculum (PLAN.md)

## Order

1. **The currency first.** The numbers or states the business talks in (prices,
   statuses, ratings, quantities): what they mean and who produces them.
2. **What is sold or managed** (the catalog, the main configuration).
3. **Where the key values come from** (calculations, engines, integrations).
4. **How users change them** (overrides, manual edits) and what can go wrong.
5. **The main transaction** (the sale, the order, the case) end to end.
6. **After it** (fulfilment, reporting, reconciliation).
7. **Architecture end to end**: systems around the product, services and
   where data lives, environments and how to debug.

That is the order of the first course, which followed its business flow. Use
`dossier/flow.md` and adapt; keep two properties: each chapter depends only on
earlier ones, and the architecture module comes last, when the learner already
knows what each service is for.

On day one, plan a **thin first pass**: one flow through steps 1-5 in 5 to 8
chapters, then list the later modules without detailing them. The `/estudar`
style reading plans built from `INDEX.md` will show which gaps matter; each gap
becomes a candidate chapter for the next pass.

## PLAN.md layout

```
# Plan of the <product> course
## 1. How to execute        (copy references/production.md §Execution, adapted to the brief)
   1.1 Before the first chapter (servers, kit, smoke tests)
   1.2 The chapter cycle (references/chapter-cycle.md)
   1.3 Rules for every chapter (the rules of SKILL.md plus every lesson of the model chapter)
   1.4 Environments and writes (from the brief)
   1.5 The index entry format
   1.6 Commits and resuming
## 2. Section 5 of every chapter (diagram conventions)
## 3. Overview (module table: module, chapters, the question the module answers)
## 4. The chapters
   #### M<N> C<N> — <title>
   - Objetivo: one sentence, "ao final você consegue X"
   - Vocabulário: 3 to 5 terms
   - O que ensinar: bullets, each with the source to reconfirm (dossier line, file, spec id)
   - Tela e captura: screens, the entity to use or create (with the course prefix), what to capture
   - Seção 5: which diagrams (ER, service view, sequence) and their sources
   - Armadilhas: known traps from dossier/traps.md
   - Pré-requisitos: chapters
## 5. Out of the plan, for later
## 6. How to report
```

A chapter's "O que ensinar" is a starting point, never a fact: the probe of
step 1 reconfirms it, and when the code disagrees, the code wins and the
deviation goes to the probe.

## Size

Chapters of 5 to 7 minutes of narration (or about 1200 to 1600 words without
narration), 3 to 5 chapters per module. A chapter teaches one mechanism. If its
"O que ensinar" needs more than five bullets, split it.

## Shared entities

Plan the course entities up front: which ones are created in which chapter and
reused later (a product in module 2, its overrides in module 4, a transaction in
module 5). Reuse keeps the captures consistent and the cleanup list short.
