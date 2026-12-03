/* eslint-disable @typescript-eslint/no-require-imports -- Standalone Node test runner. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { afterEach, test } = require("node:test");
const jwt = require("jsonwebtoken");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { NextRequest } = require("next/server");
const { createClient } = require("@supabase/supabase-js");
const { loadTs } = require("./helpers/load-ts.cjs");

const originalFetch = global.fetch;

afterEach(() => {
  global.fetch = originalFetch;
});

function createLinkMock() {
  return function MockLink({ href, children, ...props }) {
    return React.createElement("a", { href, ...props }, children);
  };
}

function createNavigationMock(redirectCalls = []) {
  return {
    useRouter: () => ({ replace: () => {}, refresh: () => {} }),
    redirect: (destination) => {
      redirectCalls.push(destination);
      const error = new Error(`NEXT_REDIRECT:${destination}`);
      error.digest = `NEXT_REDIRECT;replace;${destination};307;`;
      throw error;
    },
  };
}

const KNOWN_TICKETS = [
  {
    id: "00000000-0000-0000-0000-000000000001",
    ticket_number: "TCK-2026-00001",
    subject: "First ticket",
    full_name: "Alice Santos",
    service: "Billing",
    priority: "urgent",
    status: "closed",
    created_at: "2026-11-20T08:00:00Z",
  },
  {
    id: "00000000-0000-0000-0000-000000000002",
    ticket_number: "TCK-2026-00002",
    subject: "Second ticket",
    full_name: "Ben Cruz",
    service: "Technical Support",
    priority: "medium",
    status: "resolved",
    created_at: "2026-11-21T08:00:00Z",
  },
  {
    id: "00000000-0000-0000-0000-000000000003",
    ticket_number: "TCK-2026-00003",
    subject: "Third ticket",
    full_name: "Cara Lim",
    service: "General Inquiry",
    priority: "urgent",
    status: "waiting_for_client",
    created_at: "2026-11-22T08:00:00Z",
  },
  {
    id: "00000000-0000-0000-0000-000000000004",
    ticket_number: "TCK-2026-00004",
    subject: "Fourth ticket",
    full_name: "Dan Reyes",
    service: "Billing",
    priority: "high",
    status: "in_progress",
    created_at: "2026-11-23T08:00:00Z",
  },
  {
    id: "00000000-0000-0000-0000-000000000005",
    ticket_number: "TCK-2026-00005",
    subject: "Fifth ticket",
    full_name: "Eva Tan",
    service: "Technical Support",
    priority: "medium",
    status: "open",
    created_at: "2026-11-24T08:00:00Z",
  },
  {
    id: "00000000-0000-0000-0000-000000000006",
    ticket_number: "TCK-2026-00006",
    subject: "Sixth ticket",
    full_name: "Frank Go",
    service: "Billing",
    priority: "urgent",
    status: "new",
    created_at: "2026-11-25T08:00:00Z",
  },
  {
    id: "00000000-0000-0000-0000-000000000007",
    ticket_number: "TCK-2026-00007",
    subject: "Seventh ticket",
    full_name: "Grace Sy",
    service: "Technical Support",
    priority: "high",
    status: "open",
    created_at: "2026-11-26T08:00:00Z",
  },
];

const TICKET_ID = "00000000-0000-4000-8000-000000000001";
const NOTIFICATION_ID_1 = "50165ed7-7cdf-4de9-a64f-9368a30b1238";
const NOTIFICATION_ID_2 = "60165ed7-7cdf-4de9-a64f-9368a30b1239";
const NOTIFICATION_ID_3 = "70165ed7-7cdf-4de9-a64f-9368a30b1240";

function computeCountsRow(dataset) {
  return {
    total_tickets: dataset.length,
    urgent_tickets: dataset.filter(
      (row) =>
        row.priority === "urgent" &&
        ["new", "open", "in_progress", "waiting_for_client"].includes(
          row.status,
        ),
    ).length,
    new_count: dataset.filter((row) => row.status === "new").length,
    open_count: dataset.filter((row) => row.status === "open").length,
    in_progress_count: dataset.filter((row) => row.status === "in_progress")
      .length,
    waiting_for_client_count: dataset.filter(
      (row) => row.status === "waiting_for_client",
    ).length,
    resolved_count: dataset.filter((row) => row.status === "resolved").length,
    closed_count: dataset.filter((row) => row.status === "closed").length,
  };
}

test("TicketOverviewContent displays accurate totals, urgent count, status breakdown, and newest workspace links for a known ticket set", async (t) => {
  const originalSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "dashboard-ui-known-tickets-secret";
  t.after(() => {
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  });

  const adminToken = jwt.sign(
    { adminId: "admin-123" },
    process.env.JWT_SECRET,
    { expiresIn: "24h" },
  );

  const client = createClient("https://database.example", "test-key", {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch: async (url) => {
        const parsedUrl = new URL(url);
        if (parsedUrl.pathname === "/rest/v1/rpc/get_admin_dashboard_counts") {
          return Response.json([computeCountsRow(KNOWN_TICKETS)]);
        }
        const sorted = [...KNOWN_TICKETS]
          .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
          .slice(0, Number(parsedUrl.searchParams.get("limit") || 5));
        return Response.json(sorted);
      },
    },
  });

  const mocks = {
    "server-only": {},
    "next/link": createLinkMock(),
    "next/navigation": createNavigationMock(),
    "next/headers": {
      cookies: async () =>
        new NextRequest("https://helpdesk.example", {
          headers: { cookie: `admin_session=${adminToken}` },
        }).cookies,
    },
    "@/lib/supabase-server": { getSupabaseServerClient: () => client },
  };

  const { getAdminDashboardData } = loadTs(
    "features/admin/server/get-admin-dashboard-data.ts",
    mocks,
  );
  const { TicketOverviewContent } = loadTs(
    "features/admin/components/dashboard/TicketOverviewSection.tsx",
    mocks,
  );

  const data = await getAdminDashboardData();
  const html = renderToStaticMarkup(
    React.createElement(TicketOverviewContent, { data }),
  );

  assert.match(html, /data-testid="metric-total-tickets"[^>]*>7</);
  assert.match(html, /data-testid="metric-urgent-tickets"[^>]*>2</);
  assert.match(html, /Needs immediate attention/);

  const expectedStatusCounts = {
    new: 1,
    open: 2,
    in_progress: 1,
    waiting_for_client: 1,
    resolved: 1,
    closed: 1,
  };
  for (const [status, count] of Object.entries(expectedStatusCounts)) {
    assert.match(
      html,
      new RegExp(`data-testid="status-count-${status}"[^>]*>${count}<`),
      `Expected status ${status} to display count ${count}`,
    );
  }

  // Newest 5 tickets appear in newest-first order with workspace links; older 2 omitted.
  const idx7 = html.indexOf('href="/admin/tickets/TCK-2026-00007"');
  const idx6 = html.indexOf('href="/admin/tickets/TCK-2026-00006"');
  const idx5 = html.indexOf('href="/admin/tickets/TCK-2026-00005"');
  const idx4 = html.indexOf('href="/admin/tickets/TCK-2026-00004"');
  const idx3 = html.indexOf('href="/admin/tickets/TCK-2026-00003"');

  assert.ok(idx7 > -1 && idx6 > idx7 && idx5 > idx6 && idx4 > idx5 && idx3 > idx4);
  assert.equal(html.includes("TCK-2026-00002"), false);
  assert.equal(html.includes("TCK-2026-00001"), false);
  assert.match(html, /Priority: <\/span>/);
  assert.match(html, /Status: <\/span>/);
});

test("NotificationsInboxView renders both new-ticket and client-reply entries, conditional ticket links, and mark-read/delete controls", () => {
  const mocks = {
    "next/link": createLinkMock(),
    "next/navigation": createNavigationMock(),
  };
  const { NotificationsInboxView } = loadTs(
    "features/admin/components/dashboard/NotificationsInbox.tsx",
    mocks,
  );

  const notifications = [
    {
      id: NOTIFICATION_ID_1,
      message: "Client replied to TCK-2026-00007.",
      is_read: false,
      created_at: "2026-11-26T03:30:01Z",
      ticket_number: "TCK-2026-00007",
    },
    {
      id: NOTIFICATION_ID_2,
      message: "New ticket TCK-2026-00006 submitted.",
      is_read: true,
      created_at: "2026-11-26T03:00:00Z",
      ticket_number: "TCK-2026-00006",
    },
    {
      id: NOTIFICATION_ID_3,
      message: "New ticket TCK-2026-00001 submitted.",
      is_read: false,
      created_at: "2026-11-25T08:00:00Z",
      ticket_number: null,
    },
  ];

  const html = renderToStaticMarkup(
    React.createElement(NotificationsInboxView, {
      state: { kind: "ready", notifications, isRefreshing: false },
      onRefresh: () => {},
      onMarkAsRead: () => {},
      onDelete: () => {},
    }),
  );

  assert.match(html, /data-testid="inbox-unread-count"[^>]*>2 unread</);
  assert.match(html, /Client reply/);
  assert.match(html, /New ticket/);
  assert.match(html, /Client replied to TCK-2026-00007\./);
  assert.match(html, /New ticket TCK-2026-00006 submitted\./);

  // Links present when ticket_number is available, absent when null.
  assert.match(html, /href="\/admin\/tickets\/TCK-2026-00007"/);
  assert.match(html, /href="\/admin\/tickets\/TCK-2026-00006"/);
  assert.doesNotMatch(html, /href="\/admin\/tickets\/TCK-2026-00001"/);
  assert.match(html, /No linked ticket/);

  // Unread items expose Mark read + Delete; read items expose Read badge + Delete.
  const markReadMatches = html.match(/Mark read/g) ?? [];
  const deleteMatches = html.match(/Delete/g) ?? [];
  assert.equal(markReadMatches.length, 2);
  assert.equal(deleteMatches.length, 3);

  // Inline delete confirmation exposes Cancel and Confirm delete for the selected row.
  const confirmHtml = renderToStaticMarkup(
    React.createElement(NotificationsInboxView, {
      state: { kind: "ready", notifications, isRefreshing: false },
      confirmingDeleteId: NOTIFICATION_ID_1,
      onRefresh: () => {},
      onMarkAsRead: () => {},
      onDelete: () => {},
    }),
  );
  assert.match(confirmHtml, /Confirm delete/);
  assert.match(confirmHtml, /Cancel/);
});

test("Empty, loading, failure, and unauthorized states render distinct UI for tickets and inbox", () => {
  const mocks = {
    "next/link": createLinkMock(),
    "next/navigation": createNavigationMock(),
  };

  const {
    TicketOverviewContent,
    TicketOverviewErrorState,
    TicketOverviewSkeleton,
  } = loadTs(
    "features/admin/components/dashboard/TicketOverviewSection.tsx",
    mocks,
  );
  const { NotificationsInboxView } = loadTs(
    "features/admin/components/dashboard/NotificationsInbox.tsx",
    mocks,
  );

  const emptyTicketsHtml = renderToStaticMarkup(
    React.createElement(TicketOverviewContent, {
      data: {
        totalTickets: 0,
        urgentTickets: 0,
        statusCounts: {
          new: 0,
          open: 0,
          in_progress: 0,
          waiting_for_client: 0,
          resolved: 0,
          closed: 0,
        },
        recentTickets: [],
      },
    }),
  );
  const failedTicketsHtml = renderToStaticMarkup(
    React.createElement(TicketOverviewErrorState),
  );
  const loadingTicketsHtml = renderToStaticMarkup(
    React.createElement(TicketOverviewSkeleton),
  );

  assert.match(emptyTicketsHtml, /data-testid="recent-tickets-empty"/);
  assert.match(emptyTicketsHtml, /No tickets submitted yet/);
  assert.match(emptyTicketsHtml, /No urgent tickets right now/);
  assert.doesNotMatch(emptyTicketsHtml, /Needs immediate attention/);
  assert.doesNotMatch(emptyTicketsHtml, /role="alert"/);

  assert.match(failedTicketsHtml, /role="alert"/);
  assert.match(failedTicketsHtml, /data-testid="ticket-overview-error"/);
  assert.match(failedTicketsHtml, /Try again/);
  assert.doesNotMatch(failedTicketsHtml, /metric-total-tickets/);

  assert.match(loadingTicketsHtml, /aria-busy="true"/);
  assert.match(loadingTicketsHtml, /<progress/);

  const inboxBaseProps = {
    onRefresh: () => {},
    onMarkAsRead: () => {},
    onDelete: () => {},
  };

  const loadingInboxHtml = renderToStaticMarkup(
    React.createElement(NotificationsInboxView, {
      ...inboxBaseProps,
      state: { kind: "loading" },
    }),
  );
  const emptyInboxHtml = renderToStaticMarkup(
    React.createElement(NotificationsInboxView, {
      ...inboxBaseProps,
      state: { kind: "ready", notifications: [], isRefreshing: false },
    }),
  );
  const errorInboxHtml = renderToStaticMarkup(
    React.createElement(NotificationsInboxView, {
      ...inboxBaseProps,
      state: { kind: "error", reason: "server" },
    }),
  );
  const unauthorizedInboxHtml = renderToStaticMarkup(
    React.createElement(NotificationsInboxView, {
      ...inboxBaseProps,
      state: { kind: "unauthorized" },
    }),
  );

  assert.match(loadingInboxHtml, /data-testid="inbox-loading"/);
  assert.match(emptyInboxHtml, /data-testid="inbox-empty"/);
  assert.doesNotMatch(emptyInboxHtml, /role="alert"/);
  assert.match(errorInboxHtml, /data-testid="inbox-error"/);
  assert.match(errorInboxHtml, /role="alert"/);
  assert.match(errorInboxHtml, /Try again/);
  assert.match(unauthorizedInboxHtml, /data-testid="inbox-unauthorized"/);
  assert.match(unauthorizedInboxHtml, /href="\/admin\/login"/);
});

test("notifications client integrates with FS-11 route handlers so mark-read and delete persist across reloads", async (t) => {
  const originalSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "dashboard-inbox-persistence-secret";
  t.after(() => {
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  });

  const adminToken = jwt.sign(
    { adminId: "admin-123", email: "admin@example.com" },
    process.env.JWT_SECRET,
    { expiresIn: "24h" },
  );

  const store = [];
  let seq = 0;

  const supabase = createClient("https://database.example", "test-key", {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch: async (url, options) => {
        const parsedUrl = new URL(url);
        const method = options.method || "GET";
        const body = options.body ? JSON.parse(options.body) : null;

        if (method === "POST") {
          const payload = Array.isArray(body) ? body[0] : body;
          seq += 1;
          const row = {
            id: seq === 1 ? NOTIFICATION_ID_1 : NOTIFICATION_ID_2,
            ticket_id: payload.ticket_id,
            message: payload.message,
            is_read: false,
            created_at: `2026-11-26T04:00:0${seq}Z`,
            tickets: { ticket_number: "TCK-2026-00007" },
          };
          store.unshift(row);
          return Response.json(row, { status: 201 });
        }

        if (method === "GET") {
          return Response.json(store);
        }

        const idFilter = parsedUrl.searchParams.get("id");
        const targetId = idFilter?.startsWith("eq.") ? idFilter.slice(3) : null;
        const index = store.findIndex((item) => item.id === targetId);

        if (method === "PATCH") {
          if (index === -1) return Response.json([]);
          store[index] = { ...store[index], ...body };
          return Response.json([store[index]]);
        }

        if (method === "DELETE") {
          if (index === -1) return Response.json([]);
          const [removed] = store.splice(index, 1);
          return Response.json([{ id: removed.id }]);
        }

        throw new Error(`Unexpected Supabase method: ${method}`);
      },
    },
  });

  let activeToken = adminToken;
  const routeMocks = {
    "next/headers": {
      cookies: async () =>
        new NextRequest("https://helpdesk.example", {
          headers: activeToken ? { cookie: `admin_session=${activeToken}` } : {},
        }).cookies,
    },
    "@/lib/supabase-server": { getSupabaseServerClient: () => supabase },
  };

  const writer = loadTs("lib/notifications.ts", routeMocks);
  const listRoute = loadTs("app/api/admin/notifications/route.ts", routeMocks);
  const itemRoute = loadTs(
    "app/api/admin/notifications/[notificationId]/route.ts",
    routeMocks,
  );
  const clientApi = loadTs("features/admin/services/notifications-api.ts");

  await writer.recordNewTicketNotification({
    ticketId: TICKET_ID,
    ticketNumber: "TCK-2026-00007",
  });
  await writer.recordClientReplyNotification({
    ticketId: TICKET_ID,
    ticketNumber: "TCK-2026-00007",
  });

  // Route client fetch calls directly to the real Next.js API route handlers.
  global.fetch = async (input, init = {}) => {
    const url = typeof input === "string" ? input : input.url;
    const method = (init.method || "GET").toUpperCase();

    if (url === "/api/admin/notifications" && method === "GET") {
      return listRoute.GET();
    }

    const match = url.match(/^\/api\/admin\/notifications\/([^/]+)$/);
    if (match) {
      const notificationId = decodeURIComponent(match[1]);
      const request = new Request(`https://helpdesk.example${url}`, {
        method,
        headers: init.headers,
        body: init.body,
      });
      const context = { params: Promise.resolve({ notificationId }) };
      if (method === "PATCH") return itemRoute.PATCH(request, context);
      if (method === "DELETE") return itemRoute.DELETE(request, context);
    }

    throw new Error(`Unexpected client fetch: ${method} ${url}`);
  };

  const initial = await clientApi.fetchAdminNotifications();
  assert.equal(initial.length, 2);
  assert.equal(initial[0].message, "Client replied to TCK-2026-00007.");
  assert.equal(initial[1].message, "New ticket TCK-2026-00007 submitted.");
  assert.equal(initial[0].is_read, false);

  const marked = await clientApi.markNotificationAsRead(initial[0].id);
  assert.equal(marked.is_read, true);

  // Simulated page reload confirms mark-read persisted.
  const afterMarkReload = await clientApi.fetchAdminNotifications();
  assert.equal(afterMarkReload[0].id, initial[0].id);
  assert.equal(afterMarkReload[0].is_read, true);
  assert.equal(afterMarkReload[1].is_read, false);

  await clientApi.deleteNotificationById(initial[0].id);

  // Simulated page reload confirms delete persisted.
  const afterDeleteReload = await clientApi.fetchAdminNotifications();
  assert.equal(afterDeleteReload.length, 1);
  assert.equal(afterDeleteReload[0].id, initial[1].id);

  // Expired admin session returns 401 -> NotificationRequestError("unauthorized").
  activeToken = jwt.sign(
    { adminId: "admin-123" },
    process.env.JWT_SECRET,
    { expiresIn: -1 },
  );

  await assert.rejects(
    () => clientApi.fetchAdminNotifications(),
    (error) =>
      error instanceof clientApi.NotificationRequestError &&
      error.kind === "unauthorized" &&
      error.status === 401,
  );
  await assert.rejects(
    () => clientApi.markNotificationAsRead(initial[1].id),
    (error) =>
      error instanceof clientApi.NotificationRequestError &&
      error.kind === "unauthorized" &&
      error.status === 401,
  );
  await assert.rejects(
    () => clientApi.deleteNotificationById(initial[1].id),
    (error) =>
      error instanceof clientApi.NotificationRequestError &&
      error.kind === "unauthorized" &&
      error.status === 401,
  );
});

test("notifications API client maps 404, 400, 500, malformed payloads, network failures, and aborts", async () => {
  const clientApi = loadTs("features/admin/services/notifications-api.ts");

  global.fetch = async () => Response.json({ data: "not-an-array" }, { status: 200 });
  await assert.rejects(
    () => clientApi.fetchAdminNotifications(),
    (error) =>
      error instanceof clientApi.NotificationRequestError &&
      error.kind === "server",
  );

  global.fetch = async () => Response.json({ error: "Notification not found" }, { status: 404 });
  await assert.rejects(
    () => clientApi.markNotificationAsRead(NOTIFICATION_ID_1),
    (error) =>
      error instanceof clientApi.NotificationRequestError &&
      error.kind === "not_found" &&
      error.status === 404,
  );

  await assert.rejects(
    () => clientApi.deleteNotificationById("not-a-uuid"),
    (error) =>
      error instanceof clientApi.NotificationRequestError &&
      error.kind === "bad_request" &&
      error.status === 400,
  );

  global.fetch = async () => {
    throw new TypeError("Failed to fetch");
  };
  await assert.rejects(
    () => clientApi.fetchAdminNotifications(),
    (error) =>
      error instanceof clientApi.NotificationRequestError &&
      error.kind === "network",
  );

  global.fetch = async () => {
    throw new DOMException("Aborted", "AbortError");
  };
  await assert.rejects(
    () => clientApi.fetchAdminNotifications(),
    (error) => error instanceof Error && error.name === "AbortError",
  );
});

test("AdminDashboardPage and TicketOverviewLoader redirect expired sessions to /admin/login and handle ticket data errors", async (t) => {
  t.mock.method(console, "error", () => {});

  const pageRedirects = [];
  const { default: AdminDashboardPage } = loadTs(
    "app/admin/(protected)/dashboard/page.tsx",
    {
      "server-only": {},
      "next/link": createLinkMock(),
      "next/navigation": createNavigationMock(pageRedirects),
      "@/lib/admin-auth": { getAdminSession: async () => null },
    },
  );

  await assert.rejects(() => AdminDashboardPage(), /NEXT_REDIRECT:\/admin\/login/);
  assert.deepEqual(pageRedirects, ["/admin/login"]);

  // TicketOverviewLoader redirects on UnauthorizedAdminError
  class FakeUnauthorizedAdminError extends Error {}
  const loaderRedirects = [];
  const { TicketOverviewLoader: UnauthorizedLoader } = loadTs(
    "features/admin/components/dashboard/TicketOverviewLoader.tsx",
    {
      "server-only": {},
      "next/link": createLinkMock(),
      "next/navigation": createNavigationMock(loaderRedirects),
      "@/features/admin/server/get-admin-dashboard-data": {
        UnauthorizedAdminError: FakeUnauthorizedAdminError,
        getAdminDashboardData: async () => {
          throw new FakeUnauthorizedAdminError();
        },
      },
    },
  );

  await assert.rejects(
    () => UnauthorizedLoader(),
    /NEXT_REDIRECT:\/admin\/login/,
  );
  assert.deepEqual(loaderRedirects, ["/admin/login"]);

  // TicketOverviewLoader renders distinct TicketOverviewErrorState on DB failure
  const { TicketOverviewLoader: FailingLoader } = loadTs(
    "features/admin/components/dashboard/TicketOverviewLoader.tsx",
    {
      "server-only": {},
      "next/link": createLinkMock(),
      "next/navigation": createNavigationMock(),
      "@/features/admin/server/get-admin-dashboard-data": {
        UnauthorizedAdminError: FakeUnauthorizedAdminError,
        getAdminDashboardData: async () => {
          throw new Error("Database connection failed");
        },
      },
    },
  );

  const errorElement = await FailingLoader();
  const errorHtml = renderToStaticMarkup(errorElement);
  assert.match(errorHtml, /data-testid="ticket-overview-error"/);
  assert.match(errorHtml, /role="alert"/);
  assert.doesNotMatch(errorHtml, /Database connection failed/);

  // Verify client inbox hook redirects to /admin/login on unauthorized errors
  const hookSource = fs.readFileSync(
    path.resolve(__dirname, "../features/admin/hooks/use-admin-notifications.ts"),
    "utf8",
  );
  assert.ok(hookSource.includes('router.replace("/admin/login")'));
});
