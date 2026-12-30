/* eslint-disable @typescript-eslint/no-require-imports -- Standalone Node test runner. */
const assert = require("node:assert/strict");
const { test } = require("node:test");
const jwt = require("jsonwebtoken");
const { NextRequest } = require("next/server");
const { createClient } = require("@supabase/supabase-js");
const { loadTs } = require("./helpers/load-ts.cjs");

const ticket = {
  id: "00000000-0000-0000-0000-000000000001",
  ticket_number: "TCK-2026-00001", full_name: "Test Client", email: "client@example.com",
  user_type: "subscriber", service: "Internet", subject: "Connection issue",
  description: "Connection drops", priority: "high", status: "open", consent_given: true,
  created_at: "2026-10-01T00:00:00Z", updated_at: "2026-10-01T00:00:00Z",
};

test("admin ticket API contract and database requests", async (t) => {
  const originalSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "admin-ticket-api-test-secret";
  t.after(() => {
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  });
  t.mock.method(console, "error", () => {});
  const adminToken = jwt.sign({ adminId: "admin-123" }, process.env.JWT_SECRET, { expiresIn: "24h" });

  function setup(token = adminToken, cookieName = "admin_session") {
    const calls = [];
    const reply = { body: [ticket], status: 200, total: 27, unreadNotifications: [] };
    // Use the real Supabase query builder and intercept only its network transport.
    const client = createClient("https://database.example", "test-key", {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: {
        fetch: async (url, options) => {
          const call = { url: new URL(url), method: options.method, body: options.body, headers: new Headers(options.headers) };
          calls.push(call);
          if (call.url.pathname === "/rest/v1/notifications" && reply.status < 400) {
            return new Response(JSON.stringify(reply.unreadNotifications), {
              status: 200,
              headers: { "Content-Type": "application/json" },
            });
          }
          const body = typeof reply.body === "function" ? reply.body(call) : reply.body;
          return new Response(JSON.stringify(body), {
            status: reply.status,
            headers: { "Content-Type": "application/json", "Content-Range": `0-0/${reply.total}` },
          });
        },
      },
    });
    const mocks = {
      "server-only": {},
      "next/headers": {
        cookies: async () => new NextRequest("https://helpdesk.example", {
          headers: token ? { cookie: `${cookieName}=${token}` } : {},
        }).cookies,
      },
      "@/lib/supabase-server": { getSupabaseServerClient: () => client },
      "next/server": { ...require("next/server"), after: (callback) => afterResponse.push(callback) },
      "@/lib/ticket-email": {
        sendTicketStatusNotice: async (...args) => {
          if (email.fails) throw new Error("smtp down");
          notices.push(args);
        },
        getTicketEmailFailureReason: () => "Delivery failed",
      },
    };
    const afterResponse = [];
    const notices = [];
    const email = { fails: false };
    const detail = loadTs("app/api/admin/tickets/[ticketNumber]/route.ts", mocks);
    return {
      GET: loadTs("app/api/admin/tickets/route.ts", mocks).GET,
      getDetail: detail.GET,
      PATCH: detail.PATCH,
      calls, reply, afterResponse, notices, email,
    };
  }
  const listRequest = (query = "") => new Request(`https://helpdesk.example/api/admin/tickets${query ? `?${query}` : ""}`);
  const patchRequest = (body) => new Request(`https://helpdesk.example/api/admin/tickets/${ticket.ticket_number}`, {
    method: "PATCH", body: JSON.stringify(body),
  });
  const context = (ticketNumber = ticket.ticket_number) => ({ params: Promise.resolve({ ticketNumber }) });
  const detailRequest = () => new Request(`https://helpdesk.example/api/admin/tickets/${ticket.ticket_number}`);

  await t.test("direct handler calls reject missing, invalid, expired, and client sessions", async () => {
    const tokens = [
      "", "invalid", jwt.sign({ adminId: "admin-123" }, "wrong-secret"),
      jwt.sign({ adminId: "admin-123" }, process.env.JWT_SECRET, { expiresIn: -1 }),
      jwt.sign({ email: "client@example.com", role: "client" }, process.env.JWT_SECRET),
      jwt.sign({ adminId: "admin-123", role: "client" }, process.env.JWT_SECRET),
      jwt.sign({ email: "admin@example.com" }, process.env.JWT_SECRET),
    ];
    for (const token of tokens) {
      const api = setup(token);
      const list = await api.GET(listRequest("page=bad"));
      assert.equal(list.status, 401);
      assert.deepEqual(await list.json(), { error: "Unauthorized" });
      const detail = await api.getDetail(detailRequest(), context("bad"));
      assert.equal(detail.status, 401);
      assert.deepEqual(await detail.json(), { error: "Unauthorized" });
      const patch = await api.PATCH(new Request("https://helpdesk.example", { method: "PATCH", body: "bad JSON" }), context("bad"));
      assert.equal(patch.status, 401);
      assert.deepEqual(await patch.json(), { error: "Unauthorized" });
      assert.equal(api.calls.length, 0);
    }
    const clientCookie = setup(adminToken, "client_session");
    assert.equal((await clientCookie.GET(listRequest())).status, 401);
    assert.equal((await clientCookie.getDetail(detailRequest(), context())).status, 401);
    assert.equal((await clientCookie.PATCH(patchRequest({ status: "open" }), context())).status, 401);
    assert.equal(clientCookie.calls.length, 0);
  });

  await t.test("detail selects the chronological thread and associates files with their replies", async () => {
    const api = setup();
    const message = {
      id: "565fa917-be6e-4ddd-a0c8-def4628aeb6e", sender_type: "admin",
      body: "Refund attached.", created_at: "2026-10-02T00:00:00Z",
    };
    const file = {
      id: "cf101adb-d35d-4052-a418-6c359189156a", message_id: null,
      file_name: "statement.pdf", file_type: "application/pdf", file_size: 512,
    };
    const detail = { ...ticket, messages: [message], attachments: [
      file, { ...file, id: "3e2f70f2-be91-4f09-8281-f06d24922e9c", message_id: message.id },
    ] };
    api.reply.body = detail;
    const response = await api.getDetail(detailRequest(), context());
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("Cache-Control"), "private, no-store");
    assert.deepEqual(await response.json(), { data: detail });
    assert.equal(api.calls.length, 1);
    const [call] = api.calls;
    assert.equal(call.url.pathname, "/rest/v1/rpc/get_admin_ticket_detail");
    assert.deepEqual(JSON.parse(call.body), { p_ticket_number: ticket.ticket_number });
  });

  await t.test("detail distinguishes invalid numbers, missing tickets and tickets without replies", async () => {
    const api = setup();
    const invalid = await api.getDetail(detailRequest(), context("TCK-26-00001"));
    assert.equal(invalid.status, 400);
    assert.deepEqual(await invalid.json(), { error: "Invalid ticket number" });
    assert.equal(api.calls.length, 0);

    api.reply.body = null;
    const missing = await api.getDetail(detailRequest(), context());
    assert.equal(missing.status, 404);
    assert.deepEqual(await missing.json(), { error: "Ticket not found" });

    const detail = { ...ticket, messages: [], attachments: [] };
    api.reply.body = detail;
    const empty = await api.getDetail(detailRequest(), context());
    assert.equal(empty.status, 200);
    assert.deepEqual(await empty.json(), { data: detail });
  });

  await t.test("a backdated reply becoming visible during a long read appears only on the next GET", async () => {
    const api = setup();
    const messages = Array.from({ length: 1001 }, (_, i) => ({ id: `message-${i}` }));
    const attachments = messages.map(({ id }) => ({ id: `file-${id}`, message_id: id }));
    const before = { ...ticket, messages, attachments };
    const after = { ...before, messages: [{ id: "late" }, ...messages],
      attachments: [{ id: "late-file", message_id: "late" }, ...attachments] };

    let visible = before;
    api.reply.body = ({ url }) => {
      const snapshot = visible;
      visible = after; // Another transaction commits before the next database request.
      // Model the old offset reads too: page two would repeat message-999.
      if (url.pathname === "/rest/v1/tickets") {
        const page = (relation) => {
          const start = Number(url.searchParams.get(`${relation}.offset`));
          const size = Number(url.searchParams.get(`${relation}.limit`));
          return snapshot[relation].slice(start, start + size);
        };
        return [{ ...ticket, messages: page("messages"), attachments: page("attachments") }];
      }
      return snapshot;
    };
    for (const expected of [before, after]) {
      const response = await api.getDetail(detailRequest(), context());
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { data: expected });
    }
    assert.equal(api.calls.length, 2, "each HTTP read must use one database snapshot");
  });

  await t.test("list uses contract defaults, exact count, and stable newest-first ordering", async () => {
    const api = setup();
    const response = await api.GET(listRequest());
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { data: [{ ...ticket, has_unread: false }], page: 1, pageSize: 10, total: 27 });
    const call = api.calls[0];
    assert.equal(call.method, "GET");
    assert.equal(call.url.pathname, "/rest/v1/tickets");
    assert.equal(call.url.searchParams.get("order"), "created_at.desc,id.desc");
    assert.equal(call.url.searchParams.get("offset"), "0");
    assert.equal(call.url.searchParams.get("limit"), "10");
    assert.ok(call.headers.get("prefer").includes("count=exact"));
  });

  await t.test("filters combine with search and pagination; maximum page size is accepted", async () => {
    const api = setup();
    const response = await api.GET(listRequest("status=open&priority=high&q=connection&page=2&pageSize=50"));
    assert.deepEqual(await response.json(), { data: [{ ...ticket, has_unread: false }], page: 2, pageSize: 50, total: 27 });
    const params = api.calls[0].url.searchParams;
    assert.equal(params.get("status"), "eq.open");
    assert.equal(params.get("priority"), "eq.high");
    assert.equal(params.get("or"), '(subject.imatch."connection",ticket_number.imatch."connection")');
    assert.equal(params.get("offset"), "50");
    assert.equal(params.get("limit"), "50");
  });

  await t.test("list marks tickets with unread notifications using has_unread", async () => {
    const secondTicket = {
      ...ticket,
      id: "00000000-0000-0000-0000-000000000002",
      ticket_number: "TCK-2026-00002",
    };
    const api = setup();
    api.reply.body = [ticket, secondTicket];
    api.reply.total = 2;
    api.reply.unreadNotifications = [{ ticket_id: ticket.id }];

    const response = await api.GET(listRequest());
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      data: [
        { ...ticket, has_unread: true },
        { ...secondTicket, has_unread: false },
      ],
      page: 1,
      pageSize: 10,
      total: 2,
    });

    const notifCall = api.calls.find((call) => call.url.pathname === "/rest/v1/notifications");
    assert.ok(notifCall);
    assert.equal(notifCall.url.searchParams.get("is_read"), "eq.false");
  });

  await t.test("service filter matches one of the known services", async () => {
    const api = setup();
    const response = await api.GET(listRequest("service=Technical+Support&status=open"));
    assert.equal(response.status, 200);
    const params = api.calls[0].url.searchParams;
    assert.equal(params.get("service"), "eq.Technical Support");
    assert.equal(params.get("status"), "eq.open");
  });

  await t.test("search treats regex, wildcards, quotes, and filter syntax as literal text", async () => {
    const api = setup();
    const search = 'TCK-2026.*,priority.eq.urgent)%_"\\[a]+$';
    await api.GET(listRequest(new URLSearchParams({ q: search }).toString()));
    const condition = api.calls[0].url.searchParams.get("or");
    const match = condition.match(/^\(subject\.imatch\.("(?:[^"\\]|\\.)*"),ticket_number\.imatch\.("(?:[^"\\]|\\.)*")\)$/s);
    assert.ok(match, "Search must remain inside two quoted filter values");
    assert.equal(match[1], match[2]);
    const regex = new RegExp(JSON.parse(match[1]), "i");
    assert.equal(regex.test(`prefix ${search.toLowerCase()} suffix`), true);
    assert.equal(regex.test("TCK-2026-anything"), false);
  });

  await t.test("invalid filters and pagination return 400 without database access", async () => {
    const api = setup();
    for (const query of ["status=invalid", "priority=invalid", "service=Internet", "service=billing", "service=", "page=0", "page=-1", "page=1.5", "page=", "page=nope", "page=0x10", "pageSize=0", "pageSize=51", "pageSize=2.5", "pageSize=", "page=9007199254740992", "page=9007199254740991&pageSize=50"]) {
      const response = await api.GET(listRequest(query));
      assert.equal(response.status, 400, query);
      assert.equal(typeof (await response.json()).error, "string");
    }
    assert.equal(api.calls.length, 0);
  });

  await t.test("no matching tickets returns an empty page with zero total", async () => {
    const api = setup();
    api.reply.body = [];
    api.reply.total = 0;
    const response = await api.GET(listRequest("status=closed"));
    assert.deepEqual(await response.json(), { data: [], page: 1, pageSize: 10, total: 0 });
  });

  await t.test("database range errors use the contract's 400 response", async () => {
    const api = setup();
    api.reply.status = 416;
    api.reply.body = { code: "PGRST103", message: "Requested range not satisfiable" };
    assert.equal((await api.GET(listRequest("page=100"))).status, 400);
  });

  await t.test("PATCH supports status, priority, and both without changing other fields", async () => {
    for (const body of [{ status: "resolved" }, { priority: "urgent" }, { status: "in_progress", priority: "low" }]) {
      const api = setup();
      api.reply.body = [{ ...ticket, ...body }];
      const response = await api.PATCH(patchRequest(body), context());
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { data: { ...ticket, ...body } });
      const call = api.calls.find((candidate) => candidate.method === "PATCH");
      assert.equal(call.method, "PATCH");
      assert.equal(call.url.searchParams.get("ticket_number"), `eq.${ticket.ticket_number}`);
      assert.deepEqual(JSON.parse(call.body), body);
      assert.ok(call.headers.get("prefer").includes("return=representation"));
    }
  });

  await t.test("PATCH changes can be read back from detail, including close and reopen", async () => {
    const api = setup();
    let stored = { ...ticket };
    api.reply.body = (call) => {
      if (call.url.pathname === "/rest/v1/tickets" && call.method === "GET") {
        // Status read used to decide whether the client gets a status email.
        return [stored];
      }
      if (call.url.pathname === "/rest/v1/tickets") {
        assert.equal(call.method, "PATCH");
        assert.equal(call.url.searchParams.get("ticket_number"), `eq.${ticket.ticket_number}`);
        stored = { ...stored, ...JSON.parse(call.body) };
        return [stored];
      }
      assert.equal(call.url.pathname, "/rest/v1/rpc/get_admin_ticket_detail");
      assert.deepEqual(JSON.parse(call.body), { p_ticket_number: ticket.ticket_number });
      return { ...stored, messages: [], attachments: [] };
    };

    let expected = { ...ticket };
    for (const change of [
      { priority: "urgent" }, // Preserve the legacy service until an admin changes it.
      { service: "Billing" },
      { service: "Technical Support", status: "waiting_for_client", priority: "low" },
      { service: "General Inquiry" },
      { status: "closed" },
      { status: "open" },
    ]) {
      expected = { ...expected, ...change };
      const updated = await api.PATCH(patchRequest(change), context());
      assert.equal(updated.status, 200);
      assert.deepEqual(await updated.json(), { data: expected });

      const detail = await api.getDetail(detailRequest(), context());
      assert.equal(detail.status, 200);
      assert.deepEqual(await detail.json(), { data: { ...expected, messages: [], attachments: [] } });
    }
  });

  await t.test("PATCH emails the client once when a ticket becomes resolved or closed", async () => {
    const cases = [
      { from: "open", change: { status: "resolved" }, notice: "resolved" },
      { from: "resolved", change: { status: "closed", priority: "low" }, notice: "closed" },
      { from: "closed", change: { status: "closed" }, notice: null }, // Already closed: no repeat email.
      { from: "resolved", change: { status: "resolved" }, notice: null },
      { from: "open", change: { status: "in_progress" }, notice: null },
      { from: "open", change: { priority: "urgent" }, notice: null },
    ];
    for (const { from, change, notice } of cases) {
      const api = setup();
      let stored = { ...ticket, status: from };
      api.reply.body = (call) => {
        if (call.method === "PATCH") stored = { ...stored, ...JSON.parse(call.body) };
        return [stored];
      };
      const response = await api.PATCH(patchRequest(change), context());
      assert.equal(response.status, 200, JSON.stringify(change));
      for (const callback of api.afterResponse.splice(0)) await callback();
      assert.deepEqual(
        api.notices,
        notice ? [[ticket.email, ticket.ticket_number, notice]] : [],
        `${from} -> ${JSON.stringify(change)}`,
      );
    }
  });

  await t.test("PATCH keeps the update when the status email fails", async (t) => {
    const errors = t.mock.method(console, "error", () => {});
    const api = setup();
    let stored = { ...ticket, status: "open" };
    api.reply.body = (call) => {
      if (call.method === "PATCH") stored = { ...stored, ...JSON.parse(call.body) };
      return [stored];
    };
    api.email.fails = true;
    const response = await api.PATCH(patchRequest({ status: "resolved" }), context());
    assert.equal(response.status, 200);
    assert.equal(api.afterResponse.length, 1);
    await api.afterResponse[0]();
    assert.deepEqual(errors.mock.calls.at(-1).arguments, ["Failed to send ticket status notice.", "Delivery failed"]);
  });

  await t.test("PATCH rejects an unknown category, including when another field is valid", async () => {
    const api = setup();
    for (const change of [
      { service: "Internet" }, { service: null }, { service: "" },
      { status: "closed", service: "billing" }, { category: "Billing" },
    ]) {
      const response = await api.PATCH(patchRequest(change), context());
      assert.equal(response.status, 400);
      assert.deepEqual(await response.json(), { error: "Invalid ticket update" });
    }
    assert.equal(api.calls.length, 0);
  });

  await t.test("PATCH rejects invalid JSON, ticket numbers, empty and unauthorized fields", async () => {
    const api = setup();
    for (const body of [{}, [], null, { status: "bad" }, { priority: "bad" }, { status: null }, { priority: null }, { email: "attacker@example.com" }, { status: "open", subject: "changed" }]) {
      assert.equal((await api.PATCH(patchRequest(body), context())).status, 400, JSON.stringify(body));
    }
    for (const number of ["bad", "TCK-2026-00001-extra", "TCK-26-00001"]) {
      assert.equal((await api.PATCH(patchRequest({ status: "open" }), context(number))).status, 400);
    }
    assert.equal((await api.PATCH(new Request("https://helpdesk.example", { method: "PATCH", body: "bad JSON" }), context())).status, 400);
    assert.equal(api.calls.length, 0);
  });

  await t.test("PATCH returns the documented 404 for a missing ticket", async () => {
    const api = setup();
    api.reply.body = [];
    const response = await api.PATCH(patchRequest({ status: "closed" }), context());
    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { error: "Ticket not found" });
  });

  await t.test("database failures return JSON 500 without exposing database details", async () => {
    const api = setup();
    api.reply.status = 500;
    api.reply.body = { code: "XX000", message: "Private database details" };
    for (const response of [await api.GET(listRequest()), await api.getDetail(detailRequest(), context()), await api.PATCH(patchRequest({ status: "open" }), context())]) {
      assert.equal(response.status, 500);
      const body = await response.json();
      assert.equal(typeof body.error, "string");
      assert.equal(JSON.stringify(body).includes("Private database details"), false);
    }
  });
});
