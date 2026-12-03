# Issue 33 integration status

The client composer targets the agreed POST `/api/tickets/{ticketNumber}/messages`
contract. It shares backend validation for 1–5,000 Unicode characters after trimming
and rejects NUL, prevents concurrent sends,
preserves failed drafts, offers `/verify` on 401, and refreshes detail after 201.
A refresh failure is reported as a saved reply, avoiding a misleading resend prompt.
Closed tickets cannot be replied to. Drafts are held in memory, not persisted across navigation.

The detail projection exposes message IDs and attachment IDs/message associations.
Parsing remains compatible with the contract's optional IDs during rollout.
Submission files remain in the sidebar; associated files appear beneath their reply.

## Completed dependencies

- FS-14: the composer calls the merged reply route through a dedicated API service.
- FS-10: shared signed-download lists are integrated in the sidebar and each reply.
  Authorization failures offer verification in a new tab without losing the draft.
- Refresh conversation updates the thread in place. Verification also opens in a
  new tab, keeping the composer mounted. A 401 during post-send refresh offers
  verification while confirming the reply was saved.

## Release verification

Apply `20261203010000_atomic_client_reply_notification.sql` with the updated
route. Client message insertion now creates the inbox entry in the same database
transaction. A lost RPC response cannot lose that entry, and replays create no
duplicates. An inbox insertion failure rolls back the reply. Email remains
best-effort: a lost RPC response can prevent email dispatch, and replays do not
redispatch it. Guaranteed email delivery would require a durable outbox worker.

PR #57 follow-up: deploy `20261203000000_idempotent_client_replies.sql` before
the updated route. The composer retains an Idempotency-Key for retries of the
same pending body; confirmed success resets it. The database serializes requests
per owned ticket and returns the original reply on replay without duplicate
notification dispatch. Changed bodies use new keys. Legacy callers without a
key retain their original behavior. Run `tests/sql/client-reply-idempotency.sql`
against a migrated disposable database in addition to the Node tests.

Unmatched reply attachments remain in the attachment panel during rollout.
Download verification guidance is scoped to the failed file and disappears when
that control retries, including after successful re-verification.

Apply the merged database migrations in the target environment before testing.
Automated tests cover mocked client recovery flows and the reply/attachment services.
Live database, email delivery, and signed-file downloads still need environment testing.

1. Send as a verified owner; confirm one persisted reply and oldest-first ordering
   after refresh and reload.
2. Reject blank/oversized replies; exercise 400, 401, 404, 429, 500 and network failure.
   Confirm failed sends retain the draft and 401 offers verification.
3. Return 201 followed by a failed detail refresh; confirm the UI reports saved,
   clears the sent draft, and does not encourage resending.
4. Confirm closed tickets prevent submission and double clicks save only once.
5. Confirm each admin file appears under its own reply and the shared control
   downloads through the authorized signed route.
