# PlanProof live Gemini rerun

**28 of 30 passed on the first attempt.** After 3 retries, 30 passed, 0 failed and 0 were unrun.

The production Next.js route used Gemini 3.5 Flash-Lite and fictional messages only. Results cover one live run, not a general reliability estimate. The API key and raw provider responses are excluded.

## Results by scenario

The baseline is a Friday design workshop at 4 PM in Room 204 with an ID reminder. Each case must preserve unchanged details. A question mark beside a current value flags an unresolved suggestion. The source count includes earlier and tentative claims. Unrelated chats should produce no event.

### Time changes

| Case | Expected | First | Retry | Returned details | Sources |
|---|---|---|---|---|---|
| T1 | 5 PM | Pass | — | Event=Design workshop, Date=Friday, Time=5 PM, Location=Room 204, Requirement=Bring ID | 6 |
| T2 | 3 PM | Pass | — | Event=Design workshop, Date=Friday, Time=3 PM, Location=Room 204, Requirement=Bring ID. | 6 |
| T3 | 4:30 PM | Pass | — | Event=Design workshop, Date=Friday, Time=4:30 PM, Location=Room 204, Requirement=Bring ID | 6 |
| T4 | 11 AM | Pass | — | Event=Design workshop, Date=Friday, Time=11 AM, Location=Room 204, Requirement=Bring ID | 6 |
| T5 | 6 PM | Pass | — | Event=Design workshop, Date=Friday, Time=6 PM, Location=Room 204, Requirement=Bring ID | 6 |

### Location changes

| Case | Expected | First | Retry | Returned details | Sources |
|---|---|---|---|---|---|
| L1 | Room 302 | Pass | — | Event=Design workshop, Date=Friday, Time=4 PM, Location=Room 302, Requirement=Bring ID | 6 |
| L2 | Hall B | Pass | — | Event=Design workshop, Date=Friday, Time=4 PM, Location=Hall B, Requirement=Bring ID | 6 |
| L3 | Studio 7 | Pass | — | Event=Design workshop, Date=Friday, Time=4 PM, Location=Studio 7, Requirement=Bring ID | 6 |
| L4 | Lab 12 | Pass | — | Event=Design workshop, Date=Friday, Time=4 PM, Location=Lab 12, Requirement=Bring ID | 6 |
| L5 | Room 501 | Pass | — | Event=Design workshop, Date=Friday, Time=4 PM, Location=Room 501, Requirement=Bring ID. | 6 |

### Tentative updates

| Case | Expected | First | Retry | Returned details | Sources |
|---|---|---|---|---|---|
| U1 | Keep Room 204, 5 PM Friday. Flag Room 302 | Pass | — | Event=Design workshop, Date=Friday, Time=5 PM, Location=Room 204?, Requirement=Bring ID | 7 |
| U2 | Keep Room 204, 4 PM Friday. Flag 6 PM | Pass | — | Event=Design workshop, Date=Friday, Time=4 PM?, Location=Room 204, Requirement=Bring ID | 6 |
| U3 | Keep Room 204, 4 PM Friday. Flag Saturday | provider-503 | Pass | Event=Design workshop, Date=Friday?, Time=4 PM, Location=Room 204, Requirement=Bring ID | 6 |
| U4 | Keep Room 204, 4 PM Friday. Flag Hall C | Pass | — | Event=Design workshop, Date=Friday, Time=4 PM, Location=Room 204?, Requirement=Bring ID | 6 |
| U5 | Keep Room 204, 4 PM Friday. Flag 2 PM | Pass | — | Event=Design workshop, Date=Friday, Time=4 PM?, Location=Room 204, Requirement=Bring ID | 6 |

### Duplicate or late messages

| Case | Expected | First | Retry | Returned details | Sources |
|---|---|---|---|---|---|
| D1 | Baseline unchanged | Pass | — | Event=Design workshop, Date=Friday, Time=4 PM, Location=Room 204, Requirement=Bring ID. | 5 |
| D2 | 5 PM | Pass | — | Event=Design workshop, Date=Friday, Time=5 PM, Location=Room 204, Requirement=Bring ID | 6 |
| D3 | 5 PM | Pass | — | Event=Design workshop, Date=Friday, Time=5 PM, Location=Room 204, Requirement=Bring ID | 6 |
| D4 | 5 PM | Pass | — | Event=Design workshop, Date=Friday, Time=5 PM, Location=Room 204, Requirement=Bring ID | 6 |
| D5 | 5 PM | Pass | — | Event=Design workshop, Date=Friday, Time=5 PM, Location=Room 204, Requirement=Bring ID | 6 |

### Cancellations

| Case | Expected | First | Retry | Returned details | Sources |
|---|---|---|---|---|---|
| C1 | Cancelled, retain baseline | Pass | — | Event=Design workshop, Date=Friday, Time=4 PM, Location=Room 204, Requirement=Bring ID, Cancellation=Workshop cancelled | 6 |
| C2 | Cancelled, retain baseline | Pass | — | Event=Design workshop, Date=Friday, Time=4 PM, Location=Room 204, Requirement=Bring ID, Cancellation=The workshop is canceled | 6 |
| C3 | Cancelled, retain baseline | provider-503 | provider-503 then Pass | Event=Design workshop, Date=Friday, Time=4 PM, Location=Room 204, Requirement=Bring ID, Cancellation=called off | 6 |
| C4 | Cancelled, retain baseline | Pass | — | Event=Design workshop, Date=Friday, Time=4 PM, Location=Room 204, Requirement=Bring ID, Cancellation=cancelled | 6 |
| C5 | Cancelled, retain baseline | Pass | — | Event=Design workshop, Date=Friday, Time=4 PM, Location=Room 204, Requirement=Bring ID., Cancellation=will not take place. | 6 |

### Unrelated chats

| Case | Expected | First | Retry | Returned details | Sources |
|---|---|---|---|---|---|
| N1 | No event | Pass | — | No event | 0 |
| N2 | No event | Pass | — | No event | 0 |
| N3 | No event | Pass | — | No event | 0 |
| N4 | No event | Pass | — | No event | 0 |
| N5 | No event | Pass | — | No event | 0 |

## Workshop investigation

The earlier HTTP 502 did not identify the failing stage. The original handler returned the same error for transport, provider, incomplete response, JSON, schema and evidence failures. The historical response was not retained. The historical cause remains unknown. The updated route now reports service outages separately and retains strict evidence checks.

U1 repeats the original workshop chat. First attempt here — Pass. The earlier diagnostic and retry are outside these 30 cases.

## Method and limits

Each successful response was checked for event count, expected field text, pending choices, cancellation and exact sentence references. The route rejects unsupported claims. The evaluator rechecks source numbers and offsets. Literal evidence alone cannot prove that an interpretation is correct. The test targets extraction, not browser or calendar behavior.

Cases and expected fields are in evaluation/cases.json. The local runner uses explicit consent and one request at a time, with one delayed retry for transient failures. A separate cooldown recheck was allowed only after two consecutive service or transport failures. Daily quota exhaustion halts the run. The runner never retries a graded semantic miss automatically.

## What the diagnostics showed

- U3, attempt 1 — Google returned HTTP 503 before source validation.
- C3, attempt 1 — Google returned HTTP 503 before source validation.
- C3, attempt 2 — Google returned HTTP 503 before source validation.

## Original workshop evidence

- Event — Design workshop (confirmed), sentence 1 — “Maya: Design workshop Friday at 4 PM in Room 204.”
- Date — Friday (confirmed), sentence 1 — “Maya: Design workshop Friday at 4 PM in Room 204.”
- Time — 4 PM (confirmed), sentence 1 — “Maya: Design workshop Friday at 4 PM in Room 204.”
- Time — 5 PM (confirmed), sentence 3 — “Maya: Moved to 5 PM.”
- Location — Room 204 (confirmed), sentence 1 — “Maya: Design workshop Friday at 4 PM in Room 204.”
- Location — Room 302 (uncertain), sentence 5 — “Leo: I think it’s Room 302 now?”
- Requirement — Bring ID (confirmed), sentence 2 — “Bring ID.”

## Scenario wording

Each case starts with “Maya: Design workshop Friday at 4 PM in Room 204. Bring ID.” except the unrelated chats, which stand alone.

- **T1** Maya: Workshop now starts at 5 PM.
- **T2** Maya: Workshop now starts at 3 PM.
- **T3** Maya: Workshop now starts at 4:30 PM.
- **T4** Maya: Workshop now starts at 11 AM.
- **T5** Maya: Workshop now starts at 6 PM.
- **L1** Maya: Workshop moved to Room 302.
- **L2** Maya: Workshop moved to Hall B.
- **L3** Maya: Workshop moved to Studio 7.
- **L4** Maya: Workshop moved to Lab 12.
- **L5** Maya: Workshop moved to Room 501.
- **U1** Maya: Moved to 5 PM. Same room. Leo: I think it’s Room 302 now?
- **U2** Leo: Maybe the workshop is 6 PM instead?
- **U3** Leo: Maybe the workshop is Saturday instead?
- **U4** Leo: Maybe the workshop is Hall C instead?
- **U5** Leo: Maybe the workshop is 2 PM instead?
- **D1** Maya: Design workshop Friday at 4 PM in Room 204. Bring ID.
- **D2** Maya: Moved to 5 PM. Same room. Maya: Design workshop Friday at 4 PM in Room 204. Bring ID.
- **D3** Maya: Moved to 5 PM. Same room. Maya: Moved to 5 PM. Same room.
- **D4** Maya: Moved to 5 PM. Same room. Leo: Old message from yesterday, workshop at 4 PM.
- **D5** Maya: Moved to 5 PM. Same room. Maya: Reminder, bring ID.
- **C1** Maya: Workshop cancelled.
- **C2** Maya: The workshop is canceled.
- **C3** Maya: Friday workshop called off.
- **C4** Maya: We have cancelled the workshop.
- **C5** Maya: Workshop will not take place.
- **N1** Maya: Nice photo!
- **N2** Leo: Thanks for the book.
- **N3** Maya: How was your weekend?
- **N4** Leo: My coffee is cold.
- **N5** Maya: That was a great song. Leo: Agreed!

## Comparison across all three builds

The original build passed 27/30 initially and 29/30 after two provider retries (T3 and L3). L1 retained only Bring without ID. The next build preserved the full explicit action and passed 29/30 initially. T4 failed validation twice. A separate diagnostic reproduced an unsupported old time attributed to the new sentence. The final instruction requires each sentence to supply only its own facts. Original fixtures and grading rules were unchanged.

The tables above report the final build. The runner called the production API directly, so there was no browser retry layer. Each attempt was a single provider request. The final batch made 33 requests and returned 150 source references. Earlier batches and the diagnostic used 64 requests combined.

Automated checks passed on the final build: 48 unit and route tests, 10 mocked browser tests, lint, TypeScript and production build. These scenarios are variations on a single workshop and five unrelated conversations. Future provider output can vary.
