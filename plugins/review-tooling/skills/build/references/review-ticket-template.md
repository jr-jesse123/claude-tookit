# Template: `<system>-review-ticket`

The skill a reviewer uses on a ticket. Generate it as a project skill (`.claude/skills/<system>-review-ticket/`) once the view exists. Replace every `<…>` with the system's own values, and delete any section whose layer the system does not have.

It ships with two small scripts the build writes for the system. Their contracts are below the skill body.

---

```markdown
---
name: <system>-review-ticket
description: Review a ticket's merge requests across the <system> repos top-down with the review view - resolve the ticket's MRs to their base..head, build one architectural view of all of them (the touched flow at base, then the diff per channel, then per-element questions with their sources), verify its alerts in the code and report in chat what changed in which channel, what to confirm with the authors, and which files are code reading. Use when the user says "review <KEY>-1234", "look at the MRs of this ticket", or "what does this ticket change". Not a line-by-line bug hunt; never posts anything.
---

# Review a <system> ticket with the review view

The view shows the context first, then the diff: the flow the ticket touches as it is at base, the same drawing with each connection marked added, removed, changed or alert, and the questions past reviews asked about each kind of element that changed. The report follows the same order. It is not a quiz and it does not replace reading the code: logic inside a class is code reading, and the view says which files those are.

## Hard rules

- **Nothing leaves the session.** No MR comment, no description edit, no tracker comment, no chat message, unless the user asks for that specific post in this turn.
- **Alerts are claims until checked.** Open the code at the MR heads and confirm each alert before reporting it. Report findings in two groups: confirmed (with `repo/path:line` at the head) and not checked.
- **Say what the view cannot see.** Every limit that applies to this ticket goes in the report.
- **The view is only as fresh as the clones.** If you skip the fetch, say so.
- **A view that looks wrong is a tool gap, not a finding.** Hand it to `<system>-review-gap`.

## Preconditions

- **The tool** at `<tool path>` matches `<branch or version>`. Check with `<command>`; if it differs, ask before going on.
- **Fresh clones:** `<fetch command>`.
- **Fresh work folder.** If the extractor reuses a model it finds in its work folder, use a new folder per run, named after the ticket and the run time. Never reuse one across heads.

## Steps

### 1. Resolve the ticket's MRs

1. Read the ticket with `<tracker tool>`: title, status, branch name, attachments, description. MR links are the attachments whose URL matches `<MR URL pattern>`.
2. Resolve them to refs: `<resolver command> <KEY>-1234 --url <MR url> …`.
   - With no linked MRs, it searches the forge for the key in MR titles and descriptions. Say what the search misses (for example, a key named only in the branch).
   - Show the list to the user before building when it came from the search, holds merged MRs, or has more than four MRs.
3. MRs it could not use (repo not cloned, commit missing after the fetch) go in the report as "not drawn".

### 2. Build the view

`<view command> <MR arguments> --work <fresh folder> --title "<KEY>-1234 · <title>" --out <reviews folder>/<KEY>-1234-<date>.html`

- **Time:** `<typical duration>`. Run it in the background and tell the user.
- **Optional layers:** say which ones you used. For a frozen runtime snapshot, print its date, say it is stale past `<age>`, and remember that traffic is evidence of callers, not proof, and no traffic is a note, never a conclusion.

### 3. Read the view as data

`<summary command> <view.html> [--brief]`

- Above `<N>` boxes, lead with the per-repo summary and offer one view per MR or per repo pair.
- A view with no diff step means the change is inside classes, screens or files the tool does not read. Say that plainly and go to the questions phase and the file list.

### 4. Check the alerts and the cross-repo claims in the code

For each alert, and each claim about another repo (callers of a removed route, consumers of a changed type, a stale binding), open the code at the MR head or the default branch and confirm or refute it. Alert kinds this system has: `<list, one line each, with what to open to confirm it>`.

### 5. Report in chat, top-down

1. The ticket in one paragraph, in the system's words.
2. Context: the flow at base, in flow order from the screen or entry point, naming the channels.
3. The diff per channel, with repo pairs and the deploy order where a provider removes something a consumer still uses.
4. Findings: confirmed with evidence, then not checked; each ends with the question for the authors.
5. Questions that fired, with their evidence line and source.
6. Code reading: files with logic changes the view cannot judge, grouped by repo, in reading order.
7. Limits that apply, and the link to the view.

Offer, in one line, to post or draft anything; don't do it.

## Limits

- **Not drawn:** `<constructs the extractor does not read>`.
- **Questions** come from past review threads per element kind; a kind with no recorded source gets none.
- **Unmodelled repos:** `<list>`.
- **Other repos** are drawn at their default branch of the last fetch, not at the time the MR was opened.
- **Review recall is unproven** beyond what the build measured. Treat a clean view as "nothing in these channels", never as "safe to merge".

## Where things are

`<tool README, channel catalog, question kinds and triggers, earlier ticket views>`
```

---

## Script contracts

### MR resolver

- **In:** a ticket key, zero or more `--url <MR url>`, a forge group, `--state opened|merged|all` (default `opened`).
- **Does:** asks the forge API for each MR's `diff_refs` (base, head), maps the forge project to the local clone, fetches a missing commit by sha and then by the forge's MR ref (`refs/merge-requests/<iid>/head` on GitLab, `refs/pull/<n>/head` on GitHub). With no URLs, searches MR titles and descriptions for the key, matching it whole (`KEY-12` must not match `KEY-123`).
- **Out:** a JSON report (used, not drawn, why), then a last line with the view's MR arguments, so the skill can paste it.

### View summary

- **In:** the view's HTML, optional `--brief`.
- **Does:** reads the JSON embedded in the page (for example after `const DATA = `) with a raw JSON decoder, strips HTML from step bodies, keeps tables as text.
- **Out:** the MRs and size, alerts with detail and whether they are new at head, edge notes (deploy order, consumer switches), the context phase one line per step, the diff phase in full, and the questions phase with the code-reading files. `--brief` keeps one line per diff step except removals, warnings and steps that hold a table.

Write both against the view's real data shape, and test them on two tickets: one with MRs linked in the tracker and one found only by search.
