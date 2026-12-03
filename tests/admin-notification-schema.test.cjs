/* eslint-disable @typescript-eslint/no-require-imports -- Standalone Node test runner. */
const assert = require("node:assert/strict");
const { test } = require("node:test");
const { loadTs } = require("./helpers/load-ts.cjs");

test("notification schema accepts an empty message as allowed by OpenAPI", () => {
  const { adminNotificationSchema } = loadTs(
    "features/admin/schemas/notification.ts",
  );
  const result = adminNotificationSchema.safeParse({
    id: "50165ed7-7cdf-4de9-a64f-9368a30b1238",
    message: "",
    is_read: false,
    created_at: "2026-11-26T03:30:01Z",
    ticket_number: null,
  });

  assert.equal(result.success, true);
});
