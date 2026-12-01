# Interviews

Ask in the user's language, three or four questions per message, each with a
proposed default. Record the answers (and the defaults the user accepted) in the
course `README.md`, under "Brief" or "Decisions", with the date. A decision that
changes later gets a new dated line; do not rewrite history.

## §1 Intake (phase 1)

1. **Goal.** What should the learner be able to do after the course? Default:
   "pick up any ticket in this product and know which screen, rule, code and
   data it touches".
2. **Learner.** Role, experience with the stack, experience with the domain.
   Default: developer, fluent in the stack, new to the domain.
3. **Scope.** The whole product or one area? Default on day one: one area or one
   flow, end to end.
4. **Language** of the course (notes and code identifiers stay as they are).
5. **Time.** Total course length and chapter length. Default: chapters of 5 to 7
   minutes, modules of 3 to 5 chapters.
6. **Sources available.** Repos (and which ref is deployed to the test
   environment), spec space (Confluence, wiki, Notion, docs folder), ticket
   project and key, knowledge base if any, people to ask.
7. **Environments.** Which one may be used for captures, how to log in (a test
   account the user names; never stored in the course), what runs there.
8. **Writes.** May the course create data there? Default: yes, only entities
   named `<prefix>-*` (e.g. `curso-acme-*`), recorded for cleanup. List what is
   forbidden outright (anything that leaves the environment, permission or
   feature-flag changes, other people's data).
9. **Narration.** Audio per chapter, voice and engine. Default: off on day one
   (it doubles the cost of every correction); turn it on after the model chapter.
10. **Where the course lives** and whether it is versioned (default: a folder in
    the user's personal repo, never in the product repos).

## §2 Map (end of phase 2)

Show the touchpoint map and the business flow (`dossier/map.md`, `flow.md`), then ask:
1. Is this the flow the business actually runs? What is missing or out of order?
2. Which screens or services matter most in day-to-day tickets?
3. Which of the dossier's open questions can the user answer now?
4. Is there a person who could answer the rest (the expert questions, §5)?

## §3 Plan (end of phase 3)

Show the module table and, per chapter, the one-line goal and its prerequisites.
1. Is the order right for this learner? Anything to cut or add?
2. Chapter length and count acceptable?
3. Any chapter that needs a write the brief does not allow? (Decide now: allow
   it, change the chapter, or teach it from code only.)

## §4 Model chapter (end of phase 4)

Serve chapter 1 and ask the user to read it, then:
1. Depth: too shallow, right, too deep? Which section?
2. Was anything wrong or unclear? (Every error found here becomes a rule.)
3. Diagrams and screenshots: useful, too many, missing?
4. Narration: keep, change voice or pace, drop?
5. May phase 5 run without stops from here? (Default: yes; the user studies the
   course on demand and gives feedback then.)

## §5 Expert questions (end of phase 2, for a person, not the agent)

A short list (at most ten) the user can take to a PM, analyst or senior
developer. Prefer questions code cannot answer:
- why a rule exists, and who depends on it;
- the real order of the business flow and its exceptions;
- known traps ("what do new people always get wrong here?");
- which specs are current and which are history;
- which environment has realistic data, and which entities are safe to use.

Record the answers in the dossier with confidence C (documented by a person),
with the date and the role of who answered (no names unless the user wants them).
