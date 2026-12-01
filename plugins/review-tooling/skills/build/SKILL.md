---
name: build
description: Build, for a system or group of repos, tooling that speeds up and sharpens merge request review - survey the merge request history, catalog the architectural channels where components meet (routes, HTTP clients, queues, GraphQL, live updates, screens, stores, config), write a deterministic extractor that reads the code at any git ref without building it, draw base-vs-head views with grouping, diff states and per-element questions mined from past reviews, and finish by generating that system's own two skills (review a ticket, fix a tool gap). It does not review anything itself. Use when the user says "build review tooling for <system>", "map the channels of these repos", or wants architectural review views for a multi-repo system.
disable-model-invocation: true
---

# Build review tooling for a system

This skill produces tooling, not reviews. At the end, the target system has:
- an extractor and a viewer that read its code at any two refs;
- a channel catalog with measured coverage;
- frozen expectations with a regression;
- two skills of its own, generated from the templates in `references/`.

`${CLAUDE_SKILL_DIR}/references/worked-example.md` describes one complete build: a multi-repo system of .NET services with MassTransit, EventFlow and Refit, NestJS GraphQL BFFs, React/Apollo UIs and Helm charts. It gives the build order, the channels per stack with their join keys, and the pitfalls each one hid. Use it as a research base, not as a template to copy. Other systems have other channels and other traps.

**Known stack or new stack:**
- **A stack the worked example covers:** start from its row: what to read, what joins the two ends, which pitfalls to test for first. Measure again anyway, because counts and conventions differ per system, and freeze new expectations for the new system's MRs.
- **A stack it does not cover:** research the framework's constructs first, from its docs and from the code. Use the worked example only for the method: what to measure, how a join key was chosen, and which pitfalls had the same shape.
- **No code ships with this skill.** The extractor is written for the target system, in the target system's workspace.

## What the tooling is for

Keep these goals. They decide most design questions.
- **Review faster and more precisely,** and give a reviewer who is new to the system the mental model an experienced engineer has: the system, then the flow, then where the change sits in it, then the code.
- **Context before diff.** Show the touched flow as it is at base, then the same drawing with the change marked on it.
- **Channels are the axis.** A channel is where two components meet through a construct the framework provides: a route, an HTTP client, a queue, a GraphQL field, a live update, a screen, a store, a config key. Touching a channel's declaration changes an interaction even when no connection appears or disappears. Screens are a channel too, because they carry intent.
- **Logic inside a class is code reading.** The tooling classifies it and lists it. It never pretends to judge it.
- **No quiz.** The output informs the reviewer. It does not test them.
- **Few diagrams, one drawing.** Organise views by channel, with phases and steps, instead of producing many diagrams.

## Method rules (every step)

- **Measure before designing.** Every layer starts with a script that counts how often the thing occurs: constructs in the code, MRs touching it, runtime traffic. Keep the script and its JSON.
- **Freeze before building.** Write the expected results, with concrete MRs and values, and commit them before the code. Record any change after the freeze as a dated amendment with its reason. Report a failed expectation as failed.
- **Determinism.** The same refs give byte-identical output: sort every iteration, never use the clock, read git blobs, not the working tree.
- **No loss.** Each new layer is checked against the previous tool on every committed view. Nothing disappears unless the expectations said it would.
- **Honesty about recall.** Expectations prove the tool reads what it claims to. They do not prove reviews catch more bugs. Say which one you have shown.
- **Durability.** Long runs write to a folder in the workspace, not a scratch folder that a restart can wipe.

## Steps

### 1. Scope and baseline

- **Scope.** Agree the repo group, its default branches, where tickets live and how MRs link to them (tracker attachments, branch names, titles). Clone or fetch every repo.
- **Baseline review practice** through the forge API (GitLab, GitHub) over about one month of merged MRs:
  - human vs bot MRs, MRs per day, churn p50/p90;
  - how many MRs got a comment from another human;
  - approval rules, and which bots approve.

  This says where tooling can matter. A group where most MRs merge with no human comment needs a different tool from one with long review threads.

### 2. Learn what reviews catch

- **Mine past review threads.** Use merged MRs with human threads. Turn each recurring finding into a question attached to an **element kind** (endpoint, command, consumer, saga, store, contract, tests…), keeping its source thread.
- **Prototype by hand on one MR first.** Classify every changed file, so nothing is lost. Map each human finding to a level: intent, structure, element question, or code.
- **Test recall blind if you can.**
  - Stage the MR as the first reviewer saw it.
  - Seal the thread bodies, and forbid the tools that would leak them.
  - Score the agent's report against the threads afterwards.

  A small ground truth gives cases, not a recall percentage. Say so.

### 3. Catalog the channels and measure reach

- **List every channel** the stack declares. For each one, record:
  - what declares it;
  - what joins its two ends (a message type, a route plus a base URL from config, a field name, an operation name, a collection name);
  - the properties that matter (timeouts, retries, partitioning, nullability, targeting context);
  - how many constructs exist.
- **Classify the diffs of the history sample** by layer, from path and changed content, and measure the share of MRs touching each: connections, logic inside classes, config, screen-only UI, and so on.
- **Rank layers** by reach times review value, and build in that order. Write the catalog as a document next to the tool and keep its coverage numbers current.

### 4. Write the extractor

- **Read code at a git ref, with no build.** Read blobs with `git ls-tree`/`git cat-file` and parse with tree-sitter (or the language's parser). Where a generated file already holds the answer, read it as text; a generated schema-types file, for example, gives the GraphQL types without a compiler.
- **Output:**
  - `model.json`: every construct, with `repo/path:line`;
  - `analysis.json`: joined edges and findings;
  - a ledger of every pattern seen, resolved or not, with the reason.

  The ledger is what keeps the tool honest about its gaps.
- **Resolve names the way the runtime does.** Follow expressions to literals, options classes to config sections, `appsettings` (or its equivalent) overlaid by deployment values, and helper methods to their call sites, per host process. Join cross-repo ends on stable keys: message type or exchange, verb plus normalised route, field name, package name plus pinned version.
- **Expect house wrappers.** Organisations wrap framework constructs in their own helpers: a client registration helper, an event envelope, a queue-name helper, a feature gate around routes. Read the wrapper once, map it to the framework construct, and record it in the ledger.
- **Rules** are findings the join exposes, for example a send with no consumer, a client calling a route nobody serves, a stale broker binding, or a UI asking for a field the BFF lacks. Each rule gets a level and a test case.

### 5. Draw the view

- **Two states.** Draw the base (the merge-base the forge diffs against) and the head. Every other repo is drawn at its default branch. A ticket with several MRs is one view.
- **Phases on the same drawing:**
  1. context at base, step by step in flow order from the entry point or screen;
  2. the diff, with edges marked equal, added, removed, changed or alert, and one step per change;
  3. per-element questions: questions triggered by evidence first, the kind's other questions folded, and files with no kind listed as code reading.
- **Selection:**
  - **Seeds:** changed edges, new alerts, and boxes whose own lines changed. Seed by line range when a box sits inside a large file.
  - **Around them:** one hop out, with caps on busy hubs.
  - **Clutter:** collapse untouched repos.
- **Grouping:** a summary per repo pair and channel when a change spans more than two repos, lanes per repo, and layered left-to-right layout.
- **Output:** one self-contained HTML page with its data embedded as JSON, so an agent can read the view without looking at it.

### 6. Add layers by reach

Each layer follows the method rules. In the worked example, roughly in build order:
- per-element questions;
- HTTP clients (typed clients first, then clients registered by shared packages);
- screens: a route map from the router, plus captures of cheap mocked screen slices at base and head;
- stores and read models;
- config and deployment values;
- contract versions: version to commit through tags and the package registry;
- GraphQL types and live updates;
- runtime traffic from observability, as a frozen snapshot read by the view. The view never queries during a run.

Pick the ones the new system's reach justifies.

### 7. Generate the system's skills

Write two project skills for the new system from the templates:
- **`<system>-review-ticket`** from `${CLAUDE_SKILL_DIR}/references/review-ticket-template.md`: resolve a ticket's MRs to base..head with a small script, build the view in a fresh work folder, read it as data with a summary script, check alerts in code, and report top-down. Never post.
- **`<system>-review-gap`** from `${CLAUDE_SKILL_DIR}/references/review-gap-template.md`: reproduce, classify, measure, freeze, fix, regress and record a tool gap.

Copy the shape, not the details. Write each skill's preconditions, limits and file paths for the new system, and test both on a real ticket before handing them over.

### 8. Hand over

Report:
- what the tooling covers per channel, with measured coverage;
- what it does not cover;
- which expectations passed;
- what is still unproven, such as review recall and use on a live MR.

Keep the build's documents next to the tool. The next person adapting it will start from them, as this skill starts from the worked example.
