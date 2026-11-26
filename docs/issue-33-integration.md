# Issue 33 integration status

The client composer targets the agreed POST `/api/tickets/{ticketNumber}/messages`
contract. It trims replies, accepts 1–5,000 characters, prevents concurrent sends,
preserves failed drafts, offers `/verify` on 401, and refreshes detail after 201.
A refresh failure is reported as a saved reply, avoiding a misleading resend prompt.
Closed tickets cannot be replied to. Drafts are held in memory, not persisted across navigation.

The detail projection exposes message IDs and attachment IDs/message associations.
Parsing remains compatible with the contract's optional IDs during rollout.
Submission files remain in the sidebar; associated files appear beneath their reply.

## Deferred dependencies

- FS-14: the reply route is not present in this checkout. Saving replies, inbox
  events and email delivery remain owned by that dependency. Until it lands,
  submission displays an unavailable error and keeps the draft.
- FS-10: integrate the shared signed-download control in both attachment locations
  when available. Attachment metadata is currently displayed without a download button.
  The signed-download server route already exists.

## Integration verification when dependencies land

1. Send as a verified owner; confirm one persisted reply and oldest-first ordering
   after refresh and reload.
2. Reject blank/oversized replies; exercise 400, 401, 404, 429, 500 and network failure.
   Confirm failed sends retain the draft and 401 offers verification.
3. Return 201 followed by a failed detail refresh; confirm the UI reports saved,
   clears the sent draft, and does not encourage resending.
4. Confirm closed tickets prevent submission and double clicks save only once.
5. Confirm each admin file appears under its own reply and the shared control
   downloads through the authorized signed route.
