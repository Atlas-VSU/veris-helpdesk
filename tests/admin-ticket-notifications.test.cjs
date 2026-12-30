/* eslint-disable @typescript-eslint/no-require-imports -- Standalone Node test runner. */
const assert = require("node:assert/strict");
const { test } = require("node:test");
const jwt = require("jsonwebtoken");
const { NextRequest } = require("next/server");
const { createClient } = require("@supabase/supabase-js");
const { loadTs } = require("./helpers/load-ts.cjs");

const TICKET_ID_1 = "00000000-0000-4000-8000-000000000001";
const TICKET_ID_2 = "00000000-0000-4000-8000-000000000002";
const TICKET_NUMBER_1 = "TCK-2026-00001";
const TICKET_NUMBER_2 = "TCK-2026-00002";
const NOTIF_OLD = "50165ed7-7cdf-4de9-a64f-9368a30b1238";
const NOTIF_NEW = "60165ed7-7cdf-4de9-a64f-9368a30b1239";
const NOTIF_OTHER = "70165ed7-7cdf-4de9-a64f-9368a30b1240";

test("PATCH /api/admin/tickets/[ticketNumber]/notifications", async (t) => {
  const originalSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "admin-ticket-notifications-test-secret";
  t.after(() => {
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  });
  t.mock.method(console, "error", () => {});

  const adminToken = jwt.sign(
    { adminId: "admin-123", email: "admin@example.com" },
    process.env.JWT_SECRET,
    { expiresIn: "24h" },
  );

  function setup({
    token = adminToken,
    cookieName = "admin_session",
    tickets = [{ id: TICKET_ID_1, ticket_number: TICKET_NUMBER_1 }],
    notifications = [],
    dbErrorStatus = null,
  } = {}) {
    const calls = [];
    const ticketRows = tickets.map((row) => ({ ...row }));
    const notificationRows = notifications.map((row) => ({ ...row }));

    const client = createClient("https://database.example", "test-key", {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: {
        fetch: async (url, options = {}) => {
          const parsedUrl = new URL(url);
          const method = options.method || "GET";
          const rawBody = options.body ? JSON.parse(options.body) : null;
          calls.push({ url: parsedUrl, method, body: rawBody });

          if (dbErrorStatus) {
            return new Response(
              JSON.stringify({ code: "XX000", message: "Sensitive database details" }),
              { status: dbErrorStatus, headers: { "Content-Type": "application/json" } },
            );
          }

          if (parsedUrl.pathname.endsWith("/tickets") && method === "GET") {
            const filter = parsedUrl.searchParams.get("ticket_number");
            const target = filter?.startsWith("eq.") ? filter.slice(3) : null;
            const matched = ticketRows.filter((row) => row.ticket_number === target);
            return new Response(JSON.stringify(matched), {
              status: 200,
              headers: { "Content-Type": "application/json" },
            });
          }

          if (parsedUrl.pathname.endsWith("/notifications")) {
            const ticketFilter = parsedUrl.searchParams.get("ticket_id");
            const ticketId = ticketFilter?.startsWith("eq.") ? ticketFilter.slice(3) : null;
            const idFilter = parsedUrl.searchParams.get("id");
            const targetId = idFilter?.startsWith("eq.") ? idFilter.slice(3) : null;
            const isReadFilter = parsedUrl.searchParams.get("is_read");

            if (method === "GET") {
              let matched = notificationRows.filter((row) =>
                ticketId ? row.ticket_id === ticketId : true,
              );
              if (parsedUrl.searchParams.get("order") === "created_at.desc,id.desc") {
                matched = [...matched].sort(
                  (a, b) =>
                    b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id),
                );
              }
              const limit = parsedUrl.searchParams.get("limit");
              if (limit) matched = matched.slice(0, Number(limit));
              return new Response(JSON.stringify(matched), {
                status: 200,
                headers: { "Content-Type": "application/json" },
              });
            }

            if (method === "POST") {
              const payload = Array.isArray(rawBody) ? rawBody[0] : rawBody;
              notificationRows.push({
                id: `80165ed7-7cdf-4de9-a64f-${String(notificationRows.length + 1).padStart(12, "0")}`,
                ticket_id: payload.ticket_id ?? null,
                message: payload.message,
                is_read: Boolean(payload.is_read),
                created_at: "2026-11-26T06:00:00Z",
              });
              return new Response(JSON.stringify([]), {
                status: 201,
                headers: { "Content-Type": "application/json" },
              });
            }

            if (method === "PATCH") {
              for (const row of notificationRows) {
                if (targetId && row.id !== targetId) continue;
                if (ticketId && row.ticket_id !== ticketId) continue;
                if (isReadFilter === "eq.false" && row.is_read !== false) continue;
                Object.assign(row, rawBody);
              }
              return new Response(JSON.stringify([]), {
                status: 200,
                headers: { "Content-Type": "application/json" },
              });
            }
          }

          throw new Error(`Unexpected request: ${method} ${parsedUrl.pathname}`);
        },
      },
    });

    const mocks = {
      "next/headers": {
        cookies: async () =>
          new NextRequest("https://helpdesk.example", {
            headers: token ? { cookie: `${cookieName}=${token}` } : {},
          }).cookies,
      },
      "@/lib/supabase-server": {
        getSupabaseServerClient: () => client,
      },
    };

    return {
      route: loadTs("app/api/admin/tickets/[ticketNumber]/notifications/route.ts", mocks),
      calls,
      notificationRows,
    };
  }

  const context = (ticketNumber = TICKET_NUMBER_1) => ({
    params: Promise.resolve({ ticketNumber }),
  });

  await t.test("rejects unauthenticated and client sessions with 401", async () => {
    const clientToken = jwt.sign(
      { email: "client@example.com", role: "client" },
      process.env.JWT_SECRET,
      { expiresIn: "2h" },
    );

    for (const opts of [
      { token: "" },
      { token: clientToken },
      { token: adminToken, cookieName: "client_session" },
    ]) {
      const api = setup(opts);
      const res = await api.route.PATCH(
        new Request("https://helpdesk.example", {
          method: "PATCH",
          body: JSON.stringify({ is_read: true }),
        }),
        context(),
      );
      assert.equal(res.status, 401);
      assert.equal(api.calls.length, 0);
    }
  });

  await t.test("rejects invalid ticket numbers and invalid payloads with 400", async () => {
    const api = setup();

    const badNumberRes = await api.route.PATCH(
      new Request("https://helpdesk.example", {
        method: "PATCH",
        body: JSON.stringify({ is_read: true }),
      }),
      context("INVALID-123"),
    );
    assert.equal(badNumberRes.status, 400);

    for (const body of [{}, { is_read: "true" }, { is_read: true, extra: 1 }]) {
      const res = await api.route.PATCH(
        new Request("https://helpdesk.example", {
          method: "PATCH",
          body: JSON.stringify(body),
        }),
        context(),
      );
      assert.equal(res.status, 400);
    }

    const malformedRes = await api.route.PATCH(
      new Request("https://helpdesk.example", { method: "PATCH", body: "{bad" }),
      context(),
    );
    assert.equal(malformedRes.status, 400);
    assert.equal(api.calls.length, 0);
  });

  await t.test("returns 404 when ticket does not exist", async () => {
    const api = setup({ tickets: [] });
    for (const is_read of [true, false]) {
      const res = await api.route.PATCH(
        new Request("https://helpdesk.example", {
          method: "PATCH",
          body: JSON.stringify({ is_read }),
        }),
        context(),
      );
      assert.equal(res.status, 404);
      assert.deepEqual(await res.json(), { error: "Ticket not found" });
    }
  });

  await t.test("is_read: true marks all unread notifications for the ticket read without touching other tickets", async () => {
    const api = setup({
      tickets: [
        { id: TICKET_ID_1, ticket_number: TICKET_NUMBER_1 },
        { id: TICKET_ID_2, ticket_number: TICKET_NUMBER_2 },
      ],
      notifications: [
        { id: NOTIF_OLD, ticket_id: TICKET_ID_1, is_read: false, created_at: "2026-11-26T03:00:00Z" },
        { id: NOTIF_NEW, ticket_id: TICKET_ID_1, is_read: false, created_at: "2026-11-26T04:00:00Z" },
        { id: NOTIF_OTHER, ticket_id: TICKET_ID_2, is_read: false, created_at: "2026-11-26T05:00:00Z" },
      ],
    });

    const res = await api.route.PATCH(
      new Request("https://helpdesk.example", {
        method: "PATCH",
        body: JSON.stringify({ is_read: true }),
      }),
      context(TICKET_NUMBER_1),
    );

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { data: { total_count: 2, unread_count: 0 } });
    assert.equal(api.notificationRows.find((r) => r.id === NOTIF_OLD).is_read, true);
    assert.equal(api.notificationRows.find((r) => r.id === NOTIF_NEW).is_read, true);
    assert.equal(api.notificationRows.find((r) => r.id === NOTIF_OTHER).is_read, false);
  });

  await t.test("is_read: true returns zero counts when a ticket has no notifications", async () => {
    const api = setup({ notifications: [] });
    const res = await api.route.PATCH(
      new Request("https://helpdesk.example", {
        method: "PATCH",
        body: JSON.stringify({ is_read: true }),
      }),
      context(TICKET_NUMBER_1),
    );

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { data: { total_count: 0, unread_count: 0 } });
  });

  await t.test("is_read: false marks only the most recent notification for the ticket as unread", async () => {
    const api = setup({
      notifications: [
        { id: NOTIF_OLD, ticket_id: TICKET_ID_1, is_read: true, created_at: "2026-11-26T03:00:00Z" },
        { id: NOTIF_NEW, ticket_id: TICKET_ID_1, is_read: true, created_at: "2026-11-26T04:00:00Z" },
      ],
    });

    const res = await api.route.PATCH(
      new Request("https://helpdesk.example", {
        method: "PATCH",
        body: JSON.stringify({ is_read: false }),
      }),
      context(TICKET_NUMBER_1),
    );

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { data: { total_count: 2, unread_count: 1 } });
    assert.equal(api.notificationRows.find((r) => r.id === NOTIF_NEW).is_read, false);
    assert.equal(api.notificationRows.find((r) => r.id === NOTIF_OLD).is_read, true);
  });

  await t.test("is_read: false creates an unread notification when the ticket has none", async () => {
    const api = setup({ notifications: [] });
    const res = await api.route.PATCH(
      new Request("https://helpdesk.example", {
        method: "PATCH",
        body: JSON.stringify({ is_read: false }),
      }),
      context(TICKET_NUMBER_1),
    );

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { data: { total_count: 1, unread_count: 1 } });
    assert.equal(api.notificationRows.length, 1);
    assert.equal(api.notificationRows[0].ticket_id, TICKET_ID_1);
    assert.equal(api.notificationRows[0].is_read, false);
    assert.equal(
      api.notificationRows[0].message,
      `Ticket ${TICKET_NUMBER_1} marked as unread.`,
    );
  });

  await t.test("database failures return 500 without leaking internal details", async () => {
    const api = setup({ dbErrorStatus: 500 });
    const res = await api.route.PATCH(
      new Request("https://helpdesk.example", {
        method: "PATCH",
        body: JSON.stringify({ is_read: true }),
      }),
      context(TICKET_NUMBER_1),
    );

    assert.equal(res.status, 500);
    const body = await res.json();
    assert.equal(JSON.stringify(body).includes("Sensitive"), false);
  });
});
