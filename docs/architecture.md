# Proposed architecture

Use Next.js, TypeScript and Tailwind on Vercel. No database is planned.

1. The browser reads pasted or typed messages, a sample or a local .txt file. Manual review stays local. Before optional AI analysis, show an editable preview, the free-tier data-use warning and an explicit send action.
2. A Next.js server route validates consent and input length. It sends numbered sentences to Gemini 3.5 Flash-Lite with a JSON schema and a server-only API key in the request header. Validate the result with Zod. Do not log chat content, credentials or raw provider errors.
3. For each event and proposed field, require a message identifier, exact sentence and source offsets. Compare the original text slice with the quote. Reject mismatches. A matching quote alone cannot establish meaning, so flag uncertain interpretations for review.
4. Group updates by event. Preserve unchanged fields and ignore repeated messages. Use reliable chronology to supersede older details. Ask the user when ordering or meaning is unclear. Keep manual choices separate from source evidence.
5. Keep the draft in memory. After confirmation, generate calendar data locally using the reviewed date, time zone and duration. Offer a copied summary. Do not automatically edit calendars.

## Verification plan

Use 30 fictional sequences for Vitest coverage of evidence checks, updates, duplicates, uncertainty, cancellation and unrelated messages. Check calendar start and end times across time zones. Use Playwright for keyboard and mobile flows from input through evidence review, confirmation and export recovery.

Before implementation, decide the input limit, supported calendar destinations and how to handle unspecified time zones.
