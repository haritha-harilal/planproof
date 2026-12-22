# PlanProof

Catch a changed plan before you act on it. Compare messages, inspect the sentence behind each change and confirm a corrected calendar entry.

## Week one

The Next.js preview supports local manual review, a fixed fictional workshop comparison and optional AI extraction. Confirm and copy a summary after checking the original wording. Calendar export is still planned.

## Run locally

Use Node.js 22 or newer and npm. Run `npm ci`, then `npm run dev` and open http://localhost:3000. No API key is required.

For production checks, run `npm run lint`, `npm run typecheck` and `npm run build`. Start the compiled preview with `npm start -- --hostname 127.0.0.1 --port 3150`. In a second terminal run `npm run test:e2e` with Microsoft Edge installed. Set `PREVIEW_URL` to target another local port.

## Optional local AI setup

Use a private, ignored `.env.local` file in the repository root. Set `OPENAI_API_KEY` there and restart the local server. Never use a public environment variable for a key. The optional `OPENAI_MODEL` setting overrides `gpt-4.1-mini` and must support [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs). Live requests may incur charges.

Choose **Review plan** to stay in the browser. **Choose text for AI** opens an editable copy. Remove sensitive details before pressing **Send to OpenAI**. Only that copy (up to 12,000 characters) is segmented and sent for analysis. The optional event label stays local. The server sets `store: false` and does not persist chat text. Check every source before confirming. Exact wording alone cannot verify a model's interpretation.

Run `npm test` for synthetic unit and route tests. Browser tests mock analysis. No API key is needed for tests. Keep this preview local until access controls, rate limits and a spending policy are in place.

## Planned release flow

1. Paste or type messages, try a fictional sample or upload a text file.
2. Compare earlier and proposed details. Select a change to see its source. Resolve uncertain details manually.
3. Confirm the event and duration, then choose a calendar destination or copy the summary.

See the [architecture](docs/architecture.md), [design states](docs/design.md) and [Codex evidence](docs/evidence.md).

Release work includes publishing the repository with its history after approval, recording the actual Codex contributions and providing a live URL or runnable release with setup instructions.
