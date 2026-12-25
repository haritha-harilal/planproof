# PlanProof architecture

Next.js, TypeScript and Tailwind run on Vercel. Chat drafts stay in browser memory. Hosted quota checks store aggregate counters and UTC windows in private Blob storage. PlanProof does not save chat bodies there.

1. The browser reads pasted or typed messages, a sample or a local .txt file. Manual review stays local. Before optional AI analysis, show an editable preview, the free-tier data-use warning and an explicit send action.
2. A Next.js server route validates consent and input length. It sends numbered sentences to Gemini 3.5 Flash-Lite with a JSON schema and a server-only API key in the request header. Validate the result with Zod. Do not log chat content, credentials or raw provider errors.
3. Gemini returns sentence numbers. The server reconstructs exact quotes and offsets. Manual review instead binds whole message lines, which may contain several sentences. Compare the original text slice with the quote. Reject mismatches. A matching quote alone cannot establish meaning, so flag uncertain interpretations for review.
4. Group updates by event. Preserve unchanged fields and ignore repeated messages. Use reliable chronology to supersede older details. Ask the user when ordering or meaning is unclear. Keep manual choices separate from source evidence.
5. Keep the draft in memory. After confirmation, generate calendar data locally using the reviewed date, time zone and duration. Offer a copied summary. Do not automatically edit calendars.

## Verification plan

The separate live evaluation runner uses 30 fictional sequences covering evidence checks, updates, duplicates, uncertainty, cancellation and unrelated messages. Check calendar start and end times across time zones. Use Playwright for keyboard and mobile flows from input through evidence review, confirmation and export recovery.

Text uploads are limited to 100,000 bytes and AI drafts to 12,000 characters. Confirmation suggests the browser time zone when none is supplied and an editable one-hour duration when unknown. Google and Outlook links share reviewed details when opened. Apple and generic ICS files are generated locally. Vitest exercises deterministic logic and mocked API responses without a live provider.
