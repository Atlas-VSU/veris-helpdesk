/* eslint-disable @typescript-eslint/no-require-imports -- Standalone Node test runner. */
const assert = require("node:assert/strict");
const { test, afterEach } = require("node:test");
const { loadTs } = require("./helpers/load-ts.cjs");
const api = loadTs("features/admin-tickets/services/workspace.ts");
const originalFetch = global.fetch;
afterEach(() => { global.fetch = originalFetch; });

const number = "TCK-2026-00001";
const ticket = {
  id: "b5b927b5-d9ab-4823-aaa9-473aabbe1efe", ticket_number: number,
  full_name: "Alex Reyes", email: "alex@example.com", user_type: "student",
  service: "Billing", subject: "Duplicate charge", description: "Charged twice",
  priority: "medium", status: "open", consent_given: true,
  created_at: "2026-11-26T03:00:00Z", updated_at: "2026-11-26T03:00:00Z",
  messages: [], attachments: [],
};

test("triage writes persist through a fresh detail read", async () => {
  const stored = { ...ticket };
  global.fetch = async (url, init) => {
    assert.equal(url, "/api/admin/tickets/" + number);
    assert.equal(init.credentials, "same-origin");
    assert.equal(init.cache, "no-store");
    if (init.method === "PATCH") Object.assign(stored, JSON.parse(init.body));
    return Response.json({ data: stored });
  };
  for (const patch of [{ service: "Technical Support" }, { priority: "urgent" },
    ...["waiting_for_client", "resolved", "closed", "open"].map(status => ({ status }))]) {
    const result = await api.updateTicket(number, patch);
    const detail = await api.loadTicket(number);
    for (const [key, value] of Object.entries(patch)) {
      assert.equal(result[key], value);
      assert.equal(detail[key], value);
    }
  }
});

test("admin replies use browser multipart for text and optional files", async () => {
  for (const file of [null, new File(["%PDF-1.7"], "confirmation.pdf", { type: "application/pdf" })]) {
    global.fetch = async (url, init) => {
      assert.equal(url, "/api/admin/tickets/" + number + "/messages");
      assert.equal(init.method, "POST");
      assert.equal(init.headers, undefined);
      assert.deepEqual([...init.body.keys()], file ? ["body", "attachment"] : ["body"]);
      assert.equal(init.body.get("body"), "Checking in");
      assert.equal(init.body.get("attachment"), file);
      return Response.json({ data: {} }, { status: 201 });
    };
    await api.sendReply(number, "Checking in", file);
  }
});

test("write errors retain the status and message for recovery or sign-in", async () => {
  for (const status of [400, 401, 404, 500]) {
    global.fetch = async () => Response.json({ error: "Write failed" }, { status });
    for (const write of [() => api.sendReply(number, "Hello", null), () => api.updateTicket(number, { status: "closed" })]) {
      await assert.rejects(write, error => error instanceof api.WorkspaceError &&
        error.status === status && error.message === "Write failed");
    }
  }
});

// Drive the composer through its form and controlled inputs using the project's TS loader.
function composer(props) {
  const state = [];
  let cursor = 0;
  const { ReplyComposer } = loadTs("features/admin-tickets/components/ReplyComposer.tsx", {
    react: { useState(initial) {
      const index = cursor++;
      if (!(index in state)) state[index] = initial;
      return [state[index], value => { state[index] = typeof value === "function" ? value(state[index]) : value; }];
    } },
    "@/features/ticket-attachments": { ReplyAttachmentPicker: "picker" },
    "../services/workspace": api,
  });
  function render() {
    cursor = 0;
    const tree = ReplyComposer(props);
    function find(node, type) {
      if (!node?.props) return;
      if (node.type === type) return node;
      for (const child of [node.props.children].flat(Infinity)) {
        const found = find(child, type);
        if (found) return found;
      }
    }
    return type => find(tree, type).props;
  }
  return render;
}

test("composer keeps failed drafts, respects Close/Reopen and recovers after a saved reply", async () => {
  let pending;
  let sends = 0;
  const file = new File(["%PDF"], "example.pdf");
  const props = {
    closed: false, busy: false,
    runAction(action, report) { pending = action().catch(error => report(error.message)); return pending; },
    async send(body, attachment) {
      sends++;
      assert.equal(body, "Hello");
      assert.equal(attachment, file);
      if (sends === 1) throw new api.WorkspaceError(400, "Try another file");
    },
    async refresh() { throw new Error("Offline"); },
  };
  const render = composer(props);
  render()("textarea").onChange({ target: { value: " Hello " } });
  render()("picker").onChange(file);
  const submit = () => render()("form").onSubmit({ preventDefault() {} });
  props.closed = true;
  submit();
  assert.equal(sends, 0);
  props.closed = false;
  submit();
  await pending;
  assert.equal(render()("textarea").value, " Hello ");
  assert.equal(render()("picker").value, file);
  submit();
  await pending;
  assert.equal(render()("textarea").value, "");
  assert.equal(render()("picker").value, null);
  assert.equal(render()("button").disabled, true);
  assert.equal(sends, 2);
});

// Render the workspace with the same detail shape returned by the admin GET.
test("workspace puts each file under its request or reply and redirects on expired triage writes", async () => {
  const first = "565fa917-be6e-4ddd-a0c8-def4628aeb6e";
  const second = "17151769-2598-45ec-99f5-141279c288a1";
  const detail = { ...ticket, messages: [first, second].map((id, index) => ({
    id, body: "Reply " + index, created_at: ticket.created_at, sender_type: index ? "admin" : "client",
  })), attachments: [null, first, second].map((message_id, i) => ({
    message_id, file_name: i + ".pdf", file_type: "application/pdf", file_size: 128,
  })) };
  const destinations = [];
  const state = [detail];
  let cursor;
  const { TicketWorkspace } = loadTs("features/admin-tickets/components/TicketWorkspace.tsx", {
    react: { useEffect() {}, useRef: v => ({ current: v }), useState(initial) {
      const index = cursor++;
      if (!(index in state)) state[index] = initial;
      return [state[index], () => {}];
    } },
    "next/navigation": { useRouter: () => ({ replace: path => destinations.push(path) }) },
    "../services/workspace": api, "./PriorityBadge": { PriorityBadge: "priority" },
    "./StatusBadge": { StatusBadge: "status" }, "./ReplyComposer": { ReplyComposer: "composer" },
    "./TriageControls": { TriageControls: "triage" },
    "@/features/ticket-attachments": { ...loadTs("features/ticket-attachments/utils/format.ts"), AttachmentDownloadList: "downloads" },
  });
  function all(node, type) {
    if (!node?.props) return [];
    return [...(node.type === type ? [node.props] : []),
      ...[node.props.children].flat(Infinity).flatMap(child => all(child, type))];
  }
  cursor = 0;
  const tree = TicketWorkspace({ number });
  assert.deepEqual(all(tree, "downloads").map(list => list.attachments.map(file => file.file_name)),
    [["0.pdf"], ["1.pdf"], ["2.pdf"]]);
  global.fetch = async () => Response.json({ error: "Session expired" }, { status: 401 });
  await all(tree, "triage")[0].save({ status: "closed" }, assert.fail);
  assert.deepEqual(destinations, ["/admin/login"]);
  state[0] = { ...ticket };
  cursor = 0;
  assert.equal(all(TicketWorkspace({ number }), "li").length, 0);
});

test("updateTicketNotificationsRead sends PATCH with is_read and preserves errors", async () => {
  for (const isRead of [true, false]) {
    global.fetch = async (url, init) => {
      assert.equal(url, "/api/admin/tickets/" + number + "/notifications");
      assert.equal(init.method, "PATCH");
      assert.equal(init.credentials, "same-origin");
      assert.equal(init.cache, "no-store");
      assert.deepEqual(JSON.parse(init.body), { is_read: isRead });
      return Response.json({
        data: { total_count: 2, unread_count: isRead ? 0 : 1 },
      });
    };
    const result = await api.updateTicketNotificationsRead(number, isRead);
    assert.deepEqual(result, { total_count: 2, unread_count: isRead ? 0 : 1 });
  }

  for (const status of [400, 401, 404, 500]) {
    global.fetch = async () =>
      Response.json({ error: "Notification update failed" }, { status });
    await assert.rejects(
      () => api.updateTicketNotificationsRead(number, false),
      (error) =>
        error instanceof api.WorkspaceError &&
        error.status === status &&
        error.message === "Notification update failed",
    );
  }
});

test("workspace mark-as-unread button marks latest notification unread and redirects to /admin/tickets", async () => {
  const destinations = [];
  let refreshed = 0;
  // Hook order in TicketWorkspace: [ticket, attempt, error, busy, hasNotifications, unreadError]
  const state = [ticket, 0, "", false, true, ""];
  let cursor;
  const { TicketWorkspace } = loadTs("features/admin-tickets/components/TicketWorkspace.tsx", {
    react: {
      useEffect() {},
      useRef: (v) => ({ current: v }),
      useState(initial) {
        const index = cursor++;
        if (!(index in state)) state[index] = initial;
        return [state[index], () => {}];
      },
    },
    "next/navigation": {
      useRouter: () => ({
        replace: (path) => destinations.push(path),
        push: (path) => destinations.push(path),
        refresh: () => {
          refreshed += 1;
        },
      }),
    },
    "../services/workspace": api,
    "./PriorityBadge": { PriorityBadge: "priority" },
    "./StatusBadge": { StatusBadge: "status" },
    "./ReplyComposer": { ReplyComposer: "composer" },
    "./TriageControls": { TriageControls: "triage" },
    "@/features/ticket-attachments": {
      ...loadTs("features/ticket-attachments/utils/format.ts"),
      AttachmentDownloadList: "downloads",
    },
  });

  function all(node, type) {
    if (!node?.props) return [];
    return [
      ...(node.type === type ? [node.props] : []),
      ...[node.props.children].flat(Infinity).flatMap((child) => all(child, type)),
    ];
  }

  cursor = 0;
  const tree = TicketWorkspace({ number });
  const unreadButton = all(tree, "button").find((props) =>
    JSON.stringify(props.children).includes("Mark as unread"),
  );
  assert.ok(unreadButton, "Expected Mark as unread button when ticket has notifications");

  let requestBody = null;
  global.fetch = async (url, init) => {
    assert.equal(url, "/api/admin/tickets/" + number + "/notifications");
    assert.equal(init.method, "PATCH");
    requestBody = JSON.parse(init.body);
    return Response.json({ data: { total_count: 1, unread_count: 1 } });
  };

  await unreadButton.onClick();
  assert.deepEqual(requestBody, { is_read: false });
  assert.deepEqual(destinations, ["/admin/tickets"]);
  assert.equal(refreshed, 1);
});
