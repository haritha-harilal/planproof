# PlanProof

Catch a changed plan before you act on it. Compare messages, inspect the evidence behind each change and confirm a corrected calendar entry.

[Hosted demo](https://planproof-one.vercel.app/) · [Published release 061a856](https://github.com/haritha-harilal/planproof/commit/061a856)

## Review a plan

Samples, pasted messages and text uploads share the same review paths. **Review Manually** keeps processing in the browser. Choose an event first if the conversation contains recognized groups. Manual review starts with all its messages selected. Check the editable suggestions and enter missing details. Changing the selection resets edits. Both paths lead to calendar confirmation. Verify dates, timezone and duration before exporting.

## Run locally

Use Node.js 22 or newer and npm. Run `npm ci`, then `npm run dev` and open http://localhost:3000. No API key is required.

For production checks, run `npm run lint`, `npm run typecheck` and `npm run build`. Start the compiled preview with `npm start -- --hostname 127.0.0.1 --port 3150`. In a second terminal run `npm run test:e2e` with Microsoft Edge installed. Set `PREVIEW_URL` to target another local port.

## Optional local AI setup

Use a Gemini API project with billing disabled. Check the [free tier and quotas](https://ai.google.dev/gemini-api/docs/pricing) first. PlanProof cannot check the key's billing tier. The server calls [Gemini 3.5 Flash-Lite](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite) using the [generateContent REST API](https://ai.google.dev/api/generate-content). After consent the browser may retry invalid model output once. There is no automatic model fallback.

In the project root, use the ignored `.env.local` file. If absent, copy the blank `.env.example` once. Paste the key after `GEMINI_API_KEY=`, save and restart the server. Never put it in a public variable, a screenshot, a chat or a committed file.

Choose **Review Manually** to stay in the browser. **Analyze Plan** opens an editable copy. Use only fictional, non-sensitive material. Under [Google's unpaid service terms](https://ai.google.dev/gemini-api/terms), inputs and responses may be reviewed by people and used for product improvement. **Send to Gemini** submits only the edited copy (up to 12,000 characters) as numbered sentences. The optional event label stays local. PlanProof does not persist chat text. Verify each interpretation before confirming.

Run `npm test` for synthetic unit and route tests. Browser tests mock analysis. No API key is needed for tests. Keep the local server on loopback. Its API is for trusted local testing and does not apply the hosted quota.

## Vercel Hobby demo

Use a personal noncommercial Hobby project with automatic system environment variables enabled. Keep the Google project unbilled. Connect a private Vercel Blob store using BLOB_READ_WRITE_TOKEN and set GEMINI_API_KEY as a sensitive production-only secret. Never upload .env.local. Deploy only tracked runtime files. Confirm VERCEL_ENV is production and verify an unauthenticated request without consent cannot reach Gemini before sharing the URL.

The hosted route accepts same-origin JSON and checks Vercel country metadata against a conservative subset of [available regions](https://ai.google.dev/gemini-api/docs/available-regions). Adult developer testers must explicitly confirm fictional, non-sensitive use. Age is self-declared and IP location is approximate. Keep the demo away from underage audiences. Manual review works without AI.

A private conditional write reserves one of four requests per UTC minute and 50 per UTC day across all instances. Every attempt counts, including retries. Only aggregate counts and window numbers are saved. A single caller could exhaust this shared pool. Provider quotas may be lower. If the store is inaccessible or exhausted, AI stops. Check [Blob limits](https://vercel.com/docs/vercel-blob/usage-and-pricing) before release. No paid fallback.

Application code does not save or log chat bodies. Infrastructure may process metadata. Free Gemini submissions can be reviewed by humans. Calendar links include reviewed details in the destination URL. Use a local calendar file if you prefer.

## From input to calendar

1. Paste or type messages, try a fictional sample or upload a text file.
2. Compare earlier and proposed details. Select a change to see its source. Resolve uncertain details manually.
3. Confirm the event and duration, then choose a calendar destination or copy the summary.

See the [architecture](docs/architecture.md), [design states](docs/design.md) and [Codex evidence](docs/evidence.md).

Manual sources highlight message lines. AI sources highlight sentences. Decide whether to include unanswered reminders and acknowledge any past start before calendar export. Local changes after the linked release may differ from the hosted demo.
