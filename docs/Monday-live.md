# Monday workshop live verification

Five independent Edge sessions after the paired-evidence fix passed on the first submission. Each used Load sample, changed Friday to Monday and 5 PM to 3.30 PM, opened Analyze Plan, approved Send to Gemini and confirmed the reviewed result. No field edits, mock responses or calendar writes.

| Run | Before correction | Automatic retry | After correction | Time | Date | Room | Reminder | Calendar | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Google 503 | None | HTTP 200, no retry | 15:30 | Mon 28 Dec 2026 | 302 | Bring ID | Enabled | 7/7 |
| 2 | Value rejected | Value rejected | HTTP 200, no retry | 15:30 | Mon 28 Dec 2026 | 302 | Bring ID | Enabled | 7/7 |
| 3 | Value rejected | Value rejected | HTTP 200, no retry | 15:30 | Mon 28 Dec 2026 | 302 | Bring ID | Enabled | 7/7 |
| 4 | Value rejected | Value rejected | HTTP 200, no retry | 15:30 | Mon 28 Dec 2026 | 302 | Bring ID | Enabled | 7/7 |
| 5 | Value rejected | Value rejected | HTTP 200, no retry | 15:30 | Mon 28 Dec 2026 | 302 | Bring ID | Enabled | 7/7 |

The date is a suggestion based on the browser clock and Asia/Calcutta. The one-hour duration is an editable default. The screenshot shows run 5.

## Evidence and limits

Sentence 1 supported workshop, Monday, 4 PM and Room 204. Sentence 4 supplied 3.30 PM and sentence 5 confirmed Room 302. Sentence 2 supplied the action “bring ID” and sentence 3 supplied the affirmative reply. All returned spans and values were checked against the fictional input.

Before the last correction, five browser sessions made nine requests. Two separate diagnostic requests returned a 503 and then a response citing “bring” against both the question and the affirmative reply. That explains a reproducible rejection, but earlier failed payloads were not retained. The corrected five sessions used five requests. Total for this investigation: 16 requests. The two historical failures before this investigation are excluded.

The server retrieves exact original text by sentence ID. An answer can support a task only when its adjacent question supplies the action. Equivalent time formatting must match the clock value in the cited sentence. The consent screen discloses one possible resend for invalid output. No automatic provider outage or quota retries.

This is a repeatability check for one sample. It does not measure accuracy across other conversations. Automated checks passed: 42 unit and route tests, 10 browser tests, lint, TypeScript and production build.
