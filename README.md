# PlanProof

Catch a changed plan before you act on it. Compare messages, inspect the sentence behind each change and confirm a corrected calendar entry.

## Week one

Samples, pasted messages and text uploads share the same review paths. **Review Manually** keeps processing in the browser. Select messages first, then check the editable suggestions and enter missing details. Changing the selection resets edits. Both paths lead to calendar confirmation. Verify dates, timezone and duration before exporting.

## Run locally

Use Node.js 22 or newer and npm. Run `npm ci`, then `npm run dev` and open http://localhost:3000. No API key is required.

For production checks, run `npm run lint`, `npm run typecheck` and `npm run build`. Start the compiled preview with `npm start -- --hostname 127.0.0.1 --port 3150`. In a second terminal run `npm run test:e2e` with Microsoft Edge installed. Set `PREVIEW_URL` to target another local port.

## Optional local AI setup

Use a Gemini API project with billing disabled. Check the [free tier and quotas](https://ai.google.dev/gemini-api/docs/pricing) first. PlanProof cannot check the key's billing tier. The server calls [Gemini 3.5 Flash-Lite](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite) using the [generateContent REST API](https://ai.google.dev/api/generate-content). After consent the browser may retry invalid model output once. There is no automatic model fallback.

In the project root, use the ignored `.env.local` file. If absent, copy the blank `.env.example` once. Paste the key after `GEMINI_API_KEY=`, save and restart the server. Never put it in a public variable, a screenshot, a chat or a committed file.

Choose **Review Manually** to stay in the browser. **Analyze Plan** opens an editable copy. Use only fictional, non-sensitive material. Under [Google's unpaid service terms](https://ai.google.dev/gemini-api/terms), inputs and responses may be reviewed by people and used for product improvement. **Send to Gemini** submits only the edited copy (up to 12,000 characters) as numbered sentences. The optional event label stays local. PlanProof does not persist chat text. Verify each interpretation before confirming.

Run `npm test` for synthetic unit and route tests. Browser tests mock analysis. No API key is needed for tests. Keep this preview local until access controls, rate limits and a spending policy are in place.

## Planned release flow

1. Paste or type messages, try a fictional sample or upload a text file.
2. Compare earlier and proposed details. Select a change to see its source. Resolve uncertain details manually.
3. Confirm the event and duration, then choose a calendar destination or copy the summary.

See the [architecture](docs/architecture.md), [design states](docs/design.md) and [Codex evidence](docs/evidence.md).

Release work includes publishing the repository with its history after approval, recording the actual Codex contributions and providing a live URL or runnable release with setup instructions.
