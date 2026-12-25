# Codex evidence

## Week one — repository and planning

- **Tool** — Codex. Model name unavailable for this stage.
- **Input** — Approved Option D flow, confirmation V3 and six interface states.
- **Contribution** — Initialized local Git history, documented the proposed architecture and eight additional layouts, and wrote contributor and privacy guidance.
- **Checks** — Reviewed the existing design inventory and isolated the documentation and configuration from local assets. No application tests apply yet.
- **Evidence** — The initial commit contains the planning files. Design images and interview material remain local.

## Future entries

For each stage record the date, task, actual model if verified, Codex contribution, human decisions, checks and outcomes, and commit or public evidence link. Redact private content. Add the public repository link and live URL or runnable release when available.

## Week one — local web preview

Codex implemented the approved Option D landing and conversation input using Next.js App Router, TypeScript and Tailwind. Model name unavailable. The sample comparison is fixed and other messages require manual selection. AI extraction and calendar export remain planned.

Lint, type checking and production build passed. Playwright in Edge passed at 1440, 960, 390 and 320 pixels for source focus, privacy, sample review, file validation and manual confirmation. The mobile sample area was enlarged after screenshot review. Clipboard permissions were not tested.

## Optional AI review

The user approved publishing the landing implementation. GitHub main was verified at 74e7bdc before local AI work.

Codex added a consent screen, server-only Responses API route, Zod schema, source validation, review choices and cancellation handling. Codex model unavailable. The configured API default is gpt-4.1-mini. No live model was run.

Fourteen Vitest cases passed with fictional inputs and mocked SDK transport. Six Playwright flows passed with intercepted AI requests, including redaction, uncertainty resolution, retry, no event and cancellation. Lint, TypeScript and the production build passed. The running local server rejected missing consent. Real model accuracy, latency, cost and clipboard permissions remain untested.

## Gemini integration

The user selected Gemini for local AI review. Codex replaced the previous provider with server-only Gemini 3.5 Flash-Lite REST requests, added an editable consent step with a free-tier privacy warning and retained the local fallback. Codex model unavailable. No live model was called.

Sixteen synthetic Vitest tests and six Playwright flows passed using mocked responses. Lint, type checking and production build passed. The local preview returned HTTP 200. The private environment file was ignored and untracked. Key validity, project billing tier, live model availability and accuracy remain unverified.

## Live fictional evaluation

Codex (model unavailable) tested the production route with Gemini 3.5 Flash-Lite on 30 prewritten cases. 26 passed immediately and all 30 passed after five retries for upstream 503s. All 150 source references matched. The earlier workshop failure remains unattributed. Added stage diagnostics and a separate service-outage message without relaxing verification. 21 tests, lint, types and build passed. See [per-case report](PlanProof-Gemini-report.md).

## Calendar confirmation V3

Codex (model unavailable) implemented the approved V3 card for the complete fictional sample and reviewed Gemini details. The user selects the time zone and resolves relative dates. Duration defaults to an editable hour if unknown. Export uses UTC instants, sends only event fields through user-selected links and writes reminders as description text. Manual excerpts remain copy-only. No provider events were created. No live Gemini request was made in this stage.
Production build, lint, TypeScript, 25 unit tests and eight Edge tests passed. Checked UTC rollover, DST ambiguity, escaping, mobile and desktop navigation, prefilled URLs and downloaded file contents. External provider import was not tested.

## Confirmation date correction

Codex (model unavailable) corrected the stale weekday reported during manual sample review. The shared confirmation card now derives the weekday from the selected date, suggests the next occurrence in the selected zone and preserves manual date overrides. Explicit IANA zones take priority over the browser zone. Ambiguous abbreviations require user selection. 27 unit and route tests and eight Edge tests passed, including midnight boundaries and a Friday-to-Saturday edit. Lint, types and build passed. No live requests or provider writes.

## Unified review paths

Codex (model unavailable) removed the exact sample match after the edited sample produced a copy-only summary. Both review paths now reach V3. The Monday 3:30 PM edit passed offline on desktop and mobile and through a mocked consent-gated Gemini response. Calendar link and file checks, 29 unit and route tests, nine Edge tests, lint, TypeScript and build passed. Local suggestions use simple English patterns and require review. No live API requests or calendar writes.

## Dotted time and contextual reminders

Codex (model unavailable) reproduced the Monday sample using a mocked bare affirmative and dotted time. The Edge regression checks both source sentences, 15:30 input, Monday, Room 302 and the prefilled Google link with Bring ID. The original first-send failure was not attributable to a specific stage. Error guidance now separates oversized input, source rejection and service failures. All 39 unit and route tests, nine browser tests, lint, TypeScript and production build passed. No live Gemini or provider writes.

## Live Monday verification

Codex (model unavailable) tested Gemini 3.5 Flash-Lite in independent Edge sessions. After correcting the paired source binding, five of five sessions passed without retries. See [per-run results and initial failures](Monday-live.md).

## Calendar and Gemini release verification

Codex (model unavailable) ran the original 30 fictional scenarios through the production route with Gemini 3.5 Flash-Lite on the free tier. After a truncated reminder and an unsupported time attribution, we preserved explicit reminder phrases and clarified sentence attribution without changing the fixtures or grading. The full final run passed 28 immediately and all 30 after three retries for provider 503 responses. See the [per-case results](PlanProof-Gemini-rerun.md) for 150 source references and limitations.

All 48 unit and route tests, 10 mocked browser tests, lint, TypeScript and production build passed. The user authorized publication conditional on all cases and checks passing.

## Hosted quota and privacy preparation

Codex (model unavailable) added aggregate private Blob counters with conditional writes, streamed body limits, Retry-After, explicit adult demo consent, Vercel region restrictions and a deployment allowlist. Reviewed app storage, logging, Google free-service disclosure and calendar sharing. No real chat or live Gemini calls were used in this stage.

The local production build, lint, TypeScript, 55 automated tests and 10 Edge scenarios passed after restarting the preview. Storage and provider responses were mocked. The CLI reported logged out, so live platform configuration and public verification remain pending.

## Consent layout correction

Codex (model unavailable) reproduced the full-width checkbox squeezing the label into a narrow column on the deployed page. Separated checkbox styling from text inputs and aligned a native 20px control with wrapping text. The privacy notice and consent rules remain intact. Added regression tests at 320, 390 and 1440 pixels covering label clicks, keyboard operation, editing and disabled submission. Production build, lint, TypeScript, 55 automated tests and 13 Edge tests passed. No live AI submissions were needed.

## Source-linked review redesign

Codex (model unavailable) used the approved confirmed and uncertain review designs to pair consented messages with the current plan. Mobile shows exact sources inline. Selected rows highlight evidence, including paired reminders. Manual edits and omissions are explicit. Unresolved choices and cancellations block confirmation. The review now hands off directly to the existing V3 view.

Inspected synthetic screenshots and tested both states at 1440, 390 and 320 pixels with intercepted provider requests. Keyboard selection, edits, omission, manual attribution, paired sources, consent, cancellation and confirmation are covered. Production build, lint, TypeScript, 55 unit and route tests and 19 browser tests passed.

## List reminders and local recovery

Codex (model unavailable) traced the manual omission to a parser that excluded commas. The original failed provider response was not retained. Shared extraction now recognizes explicit item lists with paired question and affirmative reply evidence. The source verifier can derive the literal action independently of model wording in an anchored single-event exchange. Rejected suggestions can be reviewed offline with the original lines selected. Conflicts and cancellations remain visible.

During development, the fictional Tuesday workshop passed both manual review and a live Gemini 3.5 Flash-Lite request with paired sources, 5 PM, Room 405 and the complete three-item reminder. Google link and downloaded ICS contents were checked without calendar writes. Final build, lint, TypeScript, 80 unit and route tests and 22 browser tests passed.

## Shared review and event choice

Codex (model unavailable) added the seven editable sample scenarios and event selection for recognized message groups and provider results. Manual review now runs in the browser using the same source-linked review layout. Unanswered requirements need an explicit decision. Editing the schedule resets past-event acknowledgement, and an export menu closes when the start time passes. Original and edited messages remain available locally after failed requests. A possible cancellation omitted by the provider requires local review.

Production build, lint, TypeScript, 88 unit and API tests and 32 browser tests passed. Synthetic browser coverage includes desktop and mobile, both reminder decisions and exports, file uploads, switching events, local recovery and a simulated clock. Local grouping uses event vocabulary and message order. Ambiguous chat boundaries still need human review.

## Semantic and consent regression review · 25 December 2026

Codex (gpt-6.3-astra, recorded High effort) addressed denied and conditional moves, quoted history, ambiguous reversals, reminder retractions, event ownership and cancellation handling. Removing a possible cancellation from the optional sharing copy now routes a successful response back to local review. The original text stays in the browser.

The unchanged fictional challenge set went from 38 to 55 matching observations across 30 scenarios. All 25 manual and 30 verifier expectations matched, including four invalid-evidence controls. The browser-only cancellation case is separate. Local checks passed 106 unit/API tests, 35 Edge tests, lint, TypeScript and production build. The provider was mocked. Event headings, wording and chronology still use English heuristics. These checks do not measure live model accuracy.

## Release record and attribution correction

The hosted login checkpoint above was followed by deployment to [Vercel Hobby](https://planproof-one.vercel.app/) and publication of [061a856](https://github.com/haritha-harilal/planproof/commit/061a856). The release record reports 88 unit/API tests, 32 browser tests and 10 signed-out checks using intercepted analysis. A separate live fictional example produced an unanswered reminder decision. The Monday repeatability test covered one example.

The same 30-case live evaluation initially passed 26 on first attempts and 30 after five retries. The historical rerun passed 28 immediately and 30 after three retries. These are separate from Vitest and later deterministic challenges.

The original 77 sampled contexts covered two sessions. The retrospective audit excluded two later records and one duplicate, leaving 74 configured core turns. Including the tracker brought the count to 75 distinct configured project turns before 24 December 2026 at 23:36 UTC. All recorded gpt-6.3-astra at Low, including 73 completed and two aborted. Two other completed turns lacked settings. The precursor was excluded. These counts cannot identify a model per commit. Earlier unavailable-model notes remain historical. Gemini is the runtime provider and the design image model remains unknown.

## Keyboard follow-up · 25 December 2026

Codex (gpt-6.3-astra, recorded Medium effort) darkened input borders, focused the sharing heading on entry and restored the calendar trigger on Escape. The keyboard suite exercises 320, 640 and 1440 CSS pixels with fictional text.
