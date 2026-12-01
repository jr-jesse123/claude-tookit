# Worked example: review tooling for a multi-repo service group

One build of this method, on a group of a few dozen repos: .NET services with MassTransit and EventFlow, typed Refit clients and shared NuGet packages; NestJS code-first GraphQL BFFs; React/Apollo UIs; Helm charts. The code and the build record stayed in that system's workspace. This page keeps what transfers: the order, the channels per stack, the join keys, and the pitfalls each layer hid.

## The build, in order

| Step | What was produced | What it taught |
| --- | --- | --- |
| Baseline | A month of merged MRs from the forge API: authors, churn, human comments, approvals. | Most MRs merged with no comment from another human. The tool had to stand in for a reviewer who knows the system, not speed up long threads. |
| Manual prototype | One MR reviewed by levels (intent, structure, element questions, code), every file classified, per-kind questions each tied to its source thread. | Questions per element kind are cheap and useful; questions with no recorded source are noise. |
| Blind recall test | The MR staged as the first reviewer saw it, thread bodies sealed, the tools that would leak them forbidden, the agent's report scored afterwards. | The top finding matched the only human thread. One case is a case, not a recall figure. |
| First extractor | Frozen expectations on one saga MR, and a regression test every later layer re-runs. | The bug in that MR depended on per-process endpoint conventions: resolution must be per host process. |
| First views | Views for about a dozen representative MRs. | Where the view helps (cross-repo connections) and where it is blank (logic inside classes, screen-only changes). |
| Reach | Production MRs over a month classified by layer from path and content. | The build order: connections, logic, config and screen-only UI each touched a large, different share of MRs. |
| Questions phase | Element kinds, evidence triggers, a questions file with sources. | Triggers need a concrete evidence line, or the phase becomes a checklist nobody reads. |
| Ticket views | Live tickets with several MRs, one view each. | Findings a human had not raised: a UI asking for a BFF field that did not exist yet, a stale broker binding, a deploy order. |
| Channel catalog | Every channel, its join key, its coverage, its runtime signal. | Coverage numbers kept current make the gaps visible. |
| Layers | One frozen expectations file per layer (stores, config, contracts, GraphQL and live updates, read-model publishers, runtime, package clients), each with results and amendments. | Most bugs found while building were in joins and selection, not in parsing. |
| Screens | Mocked screen slices captured at base and head. | Captures are only cheap with generated mocks; see the screens row below. |
| Runtime | A frozen snapshot of observability metrics, read by the view as text on edges. | It confirmed most modelled edges, and its "no traffic" results first exposed join bugs (partition queues), not dead code. |
| Skills | A ticket-review skill and a gap-fixing skill. | The view's embedded JSON, read by a summary script, is what lets an agent review from the view. |

## Per stack: what to read, what joins, what bit

| Stack / channel | Construct read | Ends joined by | Pitfalls found |
| --- | --- | --- | --- |
| **.NET MassTransit** | `Send`/`Publish`, `IConsumer<T>`, `ReceiveEndpoint`, `EndpointConvention.Map<T>`, saga `Event<T>`/`Schedule<>` | message type and its interfaces; queue name | Endpoint conventions differ per host process. Queue names come from options, `appsettings` and deployment values, often through a house helper. Consumer topology is additive: a removed consumer leaves its binding, and messages land in the `_skipped` queue until someone unbinds it. Per-pod queues need a name pattern, not a literal. |
| **.NET EventFlow** | `ICommandBus` publishes, command handler to aggregate, `Emit` | command and event type | Domain events can be published as integration events implicitly, through a house marker interface or envelope. Read-model updaters can publish implicitly too. Both are invisible to a search for `Publish`. |
| **.NET HTTP in** | controller `[Route]` and `[Http*]` | verb plus normalised route | `api/v{version:apiVersion}` and parameter names must be normalised the same way on both ends. |
| **.NET Refit** | interfaces with `[Get("…")]` and friends; the registration that binds them to an options section | the base URL's config key in deployment values, mapped to a repo, plus the route | Interfaces with the same name live in different repos: resolve the name in the caller's file. Registration often goes through a house helper that takes the options type. Test and automation repos call everything; never alert on them. |
| **NuGet package HTTP clients** | a class in a shared package calling `IHttpClientFactory.CreateClient`, registered by a setup extension method the service calls | as Refit, read at the consumer's pinned package version | `IsPackable` can come from `Directory.Build.props`, not the project file. A box anchored at a one-line registration inside a large setup file must be seeded by that line, or every edit to the file draws it. A setup method's name can look like a client registration and register only a cache writer. |
| **Contract versions** | packable projects, `PackageReference`, the central `Directory.Packages.props` pin | version to commit: tag `v{version}`, or the registry's pipeline for a prerelease | Prerelease pins are the normal cross-repo workflow; never flag them. |
| **Config and deployment** | `appsettings*.json`, Helm `values*.yaml` | section and key (`Section__Key`) | Base Helm values overlay `appsettings`. Mask secrets but keep a digest, so a change is still visible. |
| **Stores** | read-model interfaces, store registrations, Mongo collection names, migrations | model type and collection or table name | EventFlow's MSSQL read models name tables `ReadModel-<Name>`. Store edges must not expand the selection, or every view pulls in the database. |
| **NestJS GraphQL BFF** | `@Query`, `@Mutation`, `@Subscription`, `@ResolveField`; the BFF's HTTP calls to services; code-first `@ObjectType`/`@InputType`/`@ArgsType` | field name; the service URL's env key in deployment values plus the route | No committed schema: read the classes. Generic wrappers (a `Paginated(X)` class factory) and class aliases must resolve. |
| **Live updates** | the BFF's map from broker exchange to event, through to `@Subscription` and its async iterator | exchange name to message type | A regex that requires one exchange naming shape, or that cuts a decorator body at the first `{`, silently drops most of the joins. Count the joins against the subscriptions. |
| **React/Apollo UI** | operations in `gql` tags and `.graphql` files | operation's root fields to BFF field | Exclude the codegen schema file. Seed operations by line range. |
| **Screens** | router routes, feature gates around them, the files and operations each route reaches | route to files to operations | Captures need cheap mocked slices: schema-shaped generated mocks with a stable value per field path, hand mocks only for the change's story, a second head capture as a noise mask, and fields that only animate an idle state set to `null`. |
| **Runtime** | HTTP server and client request counters, MassTransit send and consume counters, from the metrics store | job to repo through the chart name; route; queue; message type | The traces store could not filter by tag or give a service graph, so metrics were used. Metric labels turned `.` into `_`. Partition queues were `<queue>_<pod>` (consistent-hash exchange) and `<queue>_<n>` (StatefulSet ordinal). Health checks count as traffic between services. A test environment is not the default branch. Absence of traffic is a note, never a finding. |
| **Questions** | changed files typed by element kind | kind to questions with sources | No invented questions: a kind without a recorded source gets none. Triggers need concrete evidence lines. |

## Gaps found after the fact, by class

These became the classes in the gap template. Each one came from a real miss.

- **Extractor miss:** HTTP clients registered by shared packages were not modelled; about half the service pairs the runtime saw had no edge.
- **Join miss:** partition queues and the `.`/`_` label rewrite made a third of consume edges read as "no traffic".
- **Selection noise:** package boxes drawn for any change to the setup file that registers them.
- **Rendering:** a note nested inside a paragraph; a count of repo pairs worded as a count of routes.
- **Measurement error:** a reach regex counted a registration that creates no HTTP client; an expectation named types the view does not draw.

## The view

- **Phases:** context at base, diff, questions.
- **Selection:** seeds, then one hop, then busy-hub caps.
- **Grouping:** a per-repo summary above two repos; lanes per repo.
- **Output:** one HTML page with `const DATA = {…}`. The ticket-review skill reads that JSON with a summary script instead of looking at the page.

## What was never proven

- **Review recall over a sample of MRs.** There is one blind run on one MR, and its ground truth is tiny.
- **Use on a live MR** during its actual review. All views were made after the fact or by the tool's author.
- **Screens beyond two UI MRs,** and a change visible only on another data path.
