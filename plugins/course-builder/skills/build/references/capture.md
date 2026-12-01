# Captures, hypothesis tests and back-end traces

## Choosing a capture strategy

| What the product offers | Strategy | Confidence of screen claims |
|---|---|---|
| A web UI in a test environment | browser automation (Playwright MCP): screenshots, DOM text, network requests | A (captured) |
| A UI that runs only locally | start it locally against the test back end; same as above | A, say which back end |
| An API only | recorded HTTP calls (request, response, status, trace id) saved as JSON next to the chapter | A for the API, no screen section |
| No runnable environment | code-only chapter; section 4 shows code excerpts instead of screens | the chapter header says "sem captura"; behaviour claims rest on code |

Say in the chapter's `env` which strategy and which environment were used.

## Screenshots

- Write browser scripts as files under the course `scripts/` and run them
  through the browser tool's "run code" call with a filename; one script per
  capture, resumable, named `capture-m<N>-c<N>[-what].js`.
- Mark the UI with CSS injected only for the capture (3 px red outline), then
  remove it; the chapter says the marks were added.
- One screenshot per step of section 4; full page only when the layout matters.
- Before reusing a capture, open the image and confirm it shows what the
  caption says. Shared browser tabs produce wrong captures (the first course
  got a blank page from another tool).
- For each API call that matters, save the response JSON and its trace or
  correlation id (a response header such as `contextkey`, `x-request-id`,
  `traceparent`) in `m<N>/README.md`, so the back-end logs can be read later.

## Testing a hypothesis

When the code reading leaves two explanations, run the cheapest test that
splits them, and record it in the probe:
1. **Compare the API response with the screen.** Wrong data from the API points
   to the back end; right data shown wrong points to the UI.
2. **Vary one input** on a course entity (another value, another date range)
   and capture both.
3. **Intercept a response** (`page.route` + `route.fetch` + `route.fulfill`) to
   see how the UI behaves with a given payload. Label it a control, never a
   reproduction.
4. **Read the back-end trace** of a captured call by its trace id, read-only,
   when the question is which service did what.

If no test is possible within the write rules, the question stays open in the
chapter.

## Writes

Only what the brief allows, only on `<prefix>-*` entities, each recorded with
its id in `m<N>/README.md` under "Entities to clean up". Ask nothing during
phase 5: if a capture needs a write the brief does not allow, skip that step,
record it in the probe and the chapter, and continue.
