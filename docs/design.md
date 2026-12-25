# PlanProof design guide

Use Option D with a minimal violet palette. Pair amber with a clear label for decisions that require user input. Keep the original wording accessible on mobile and desktop.

## Main flow

- **Input** — Paste, type, load a fictional sample or choose a .txt file.
- **Review** — Show previous and proposed values together. Selecting a field highlights its source sentence in AI review or the supporting line in manual review. Choose a recognized event first. Manual review preselects all messages and resets edits when the selection changes. Unanswered reminders require an explicit choice.
- **Confirmation V3** — Show the reviewed event with its duration. The calendar dropdown and Copy summary appear below the event. Export requires acknowledgement when the start is in the past, even if the page was left open across that time.

## Six approved states

| State | Behavior |
| --- | --- |
| Loading | Show progress and prevent duplicate submissions. |
| Retry | Keep the input available and offer another attempt. |
| Bad file | Explain the file problem and offer .txt selection or paste. |
| No event | Invite the user to add relevant messages. |
| Multiple events | Let the user choose one event before review. |
| Cancellation | Show the cancellation evidence and prevent a new active calendar entry. |

## Eight proposed inline layouts

| Condition | Response |
| --- | --- |
| Empty input | Show a prompt beside the input and disable comparison. |
| Oversized input | Show the limit and let the user shorten the text. |
| Missing date or time | Mark the missing field and require a value before export. |
| Conflicting details | Show alternatives with sources in amber and request a choice. |
| Duplicates | Group repeats without restoring an older value. |
| Past event | Show a warning beside the date and ask for verification. |
| Unchanged plan | Show the current details without inventing a change. |
| Calendar failure | Keep the confirmed event visible with retry and copy summary. |
