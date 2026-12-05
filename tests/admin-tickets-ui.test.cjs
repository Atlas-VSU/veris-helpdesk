/* eslint-disable @typescript-eslint/no-require-imports -- Standalone Node test runner. */
const assert = require("node:assert/strict");
const { test } = require("node:test");
const { loadTs } = require("./helpers/load-ts.cjs");

const { AdminTicketsApiError, fetchAdminTickets } = loadTs(
  "features/admin-tickets/services/api.ts",
);

test("fetchAdminTickets forwards query params, credentials, and abort signal", async () => {
  const originalFetch = global.fetch;
  let capturedUrl = null;
  let capturedInit = null;
  const controller = new AbortController();

  global.fetch = async (url, init) => {
    capturedUrl = url;
    capturedInit = init;
    return new Response(
      JSON.stringify({ data: [], page: 2, pageSize: 10, total: 0 }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  };

  try {
    const res = await fetchAdminTickets(
      { status: "open", priority: "high", service: "Billing", q: "login", page: 2, pageSize: 10 },
      controller.signal,
    );

    assert.equal(
      capturedUrl,
      "/api/admin/tickets?status=open&priority=high&service=Billing&q=login&page=2&pageSize=10",
    );
    assert.equal(capturedInit.credentials, "include");
    assert.equal(capturedInit.cache, "no-store");
    assert.equal(capturedInit.signal, controller.signal);
    assert.deepEqual(res, { data: [], page: 2, pageSize: 10, total: 0 });
  } finally {
    global.fetch = originalFetch;
  }
});

test("fetchAdminTickets throws AdminTicketsApiError preserving HTTP status", async () => {
  const originalFetch = global.fetch;

  global.fetch = async () =>
    new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });

  try {
    await assert.rejects(
      () => fetchAdminTickets({ page: 1, pageSize: 10 }),
      (err) =>
        err instanceof AdminTicketsApiError &&
        err.status === 401 &&
        err.message === "Unauthorized",
    );
  } finally {
    global.fetch = originalFetch;
  }
});

test("fetchAdminTickets falls back to HTTP status message on non-JSON error", async () => {
  const originalFetch = global.fetch;

  global.fetch = async () => new Response("Internal Server Error", { status: 500 });

  try {
    await assert.rejects(
      () => fetchAdminTickets(),
      (err) =>
        err instanceof AdminTicketsApiError &&
        err.status === 500 &&
        err.message === "Unable to load tickets (HTTP 500)",
    );
  } finally {
    global.fetch = originalFetch;
  }
});

test("service counts as an active filter and starts empty", () => {
  const { DEFAULT_FILTERS, SERVICE_FILTER_OPTIONS, hasActiveFilters } = loadTs(
    "features/admin-tickets/constants/index.ts",
  );
  assert.equal(DEFAULT_FILTERS.service, "");
  assert.equal(hasActiveFilters(DEFAULT_FILTERS), false);
  assert.equal(hasActiveFilters({ ...DEFAULT_FILTERS, service: "Billing" }), true);
  assert.deepEqual(
    SERVICE_FILTER_OPTIONS.map((option) => option.value),
    ["Billing", "Technical Support", "General Inquiry"],
  );
});
