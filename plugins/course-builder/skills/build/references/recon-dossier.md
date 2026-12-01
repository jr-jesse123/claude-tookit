# Phase 2: reconnaissance and the dossier

The dossier replaces the knowledge base the first course had. That base gave
four things, and the dossier must give the same: a checked vocabulary, a map of
the business flow (which decided the module order), known traps, and `file:line`
anchors to start reading from. Notice what it did not give: correctness. That
came from reopening the primary source for every claim, which works on day one.

## Layout

```
dossier/
  glossary.md     term · full form · one-line meaning · where it shows (screen, code type, table) · confidence · source
  flow.md         the business flow as numbered steps, each with its screen, its endpoint and its main entity
  map.md          touchpoints: repos, entry points, contracts, data stores, screens and routes, environments, logs
  sources.md      specs, wiki pages, ticket queries, people; what each is good for and how current it looks
  traps.md        divergences found (spec vs code, docs vs screen, stale notes), each with both sides and sources
  questions.md    open questions, each tied to the chapter that needs it; the expert questions (interviews §5)
```

Every line carries a confidence level and one source:
**A** code read at the deployed ref (`repo/path:line@hash`), **B** config only,
**C** documented only (spec, wiki, a person), **D** inferred. Chapters cite the
dossier with `dossier(...)` claims only for vocabulary and for "the spec says";
a behaviour claim goes back to the code or a capture.

## Order of work

Breadth first, a few hours at most; the chapters go deep later.

1. **Business, from documents.** List the spec spaces and read the index pages,
   not every page. From the ticket tracker, take the last few hundred done
   stories and bugs of the scope: count the most frequent components, screens
   and terms (titles and labels are enough). Read the acceptance criteria of a
   handful of done stories per frequent area: they state business rules in the
   team's own words. Draft `glossary.md` and `flow.md` (confidence C).
2. **UI.** Find the route table (router config, `routes.*`, page folders), and
   map each step of `flow.md` to a route. Log in to the test environment with
   the account the brief names, open each mapped screen once, take one
   unmarked screenshot per screen into `dossier/shots/`, and record the API
   calls each screen makes (network panel or the browser tool's request list).
   No writes here.
3. **Code.** Per repo: language and framework, entry points (controllers,
   handlers, CLI), generated clients and contracts (OpenAPI, `*.g.cs`,
   `src/api/generated/`, protobuf), persistence (migrations, ORM configs,
   schemas), configuration per environment, and the inter-service calls. Join
   them to the screens through the endpoints from step 2. Upgrade glossary and
   flow lines to confidence A where the code confirms them.
4. **Environments and observability.** Which ref each environment runs, how to
   read logs and traces, which id ties a UI call to back-end logs (a correlation
   or context header). Note what is reachable from this machine (proxy, VPN).
5. **Traps and questions.** Every place where two sources disagree goes to
   `traps.md`. Every gap a chapter will need goes to `questions.md`.

## How deep is enough

Stop when every step of `flow.md` has a screen, an endpoint, a code entry point
and a main entity, each at least at confidence C, and the main entities have a
data store at confidence A or B. The rest is found chapter by chapter.

## With an existing knowledge base

Read it first; it shortens steps 1 and 3. Copy nothing into the dossier as
fact: record a note's claim as a lead with confidence C and the note as its
source, then confirm it in the code like any other. In the first course, notes
were stale in several places (moved line numbers, a file format that changed,
a login flow that changed).

## Writing back

If the workspace keeps a knowledge base, offer at the end of the course (not
during it) to turn the dossier's A-level findings into notes, through the
workspace's own process for that.
