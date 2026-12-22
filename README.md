# PlanProof

Catch a changed plan before you act on it. Compare messages, inspect the sentence behind each change and confirm a corrected calendar entry.

## Week one

The local Next.js preview implements the landing page and a browser-only review flow. The fictional workshop sample has a fixed comparison. For other chats, select the original lines manually. This preview does not use AI or create calendar entries.

## Run locally

Use Node.js 22 or newer and npm. Run `npm ci`, then `npm run dev` and open http://localhost:3000. No API key is required.

For production checks, run `npm run lint`, `npm run typecheck` and `npm run build`. Start the compiled preview with `npm start -- --hostname 127.0.0.1 --port 3150`. In a second terminal run `npm run test:e2e` with Microsoft Edge installed. Set `PREVIEW_URL` to target another local port.

## Planned release flow

1. Paste or type messages, try a fictional sample or upload a text file.
2. Compare earlier and proposed details. Select a change to see its source. Resolve uncertain details manually.
3. Confirm the event and duration, then choose a calendar destination or copy the summary.

See the [architecture](docs/architecture.md), [design states](docs/design.md) and [Codex evidence](docs/evidence.md).

Release work includes publishing the repository with its history after approval, recording the actual Codex contributions and providing a live URL or runnable release with setup instructions.
