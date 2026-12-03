/* eslint-disable @typescript-eslint/no-require-imports -- Standalone Node test runner. */
const assert = require("node:assert/strict");
const { test, afterEach } = require("node:test");
const { loadTs } = require("./helpers/load-ts.cjs");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const api = loadTs("features/client-ticket/services/ticket-reply-api.ts");
const detail = loadTs("features/client-ticket/services/ticket-detail-api.ts");
const originalFetch = global.fetch;
afterEach(() => { global.fetch = originalFetch; });

function harness(onSent = async () => {}, closed = false) {
  const slots = [];
  let cursor = 0;
  const { TicketReplyForm } = loadTs("features/client-ticket/components/ticket-reply-form.tsx", {
    react: {
      useState(initial) {
        const index = cursor++;
        if (!(index in slots)) slots[index] = initial;
        return [slots[index], (value) => { slots[index] = value; }];
      },
      useRef(initial) {
        const index = cursor++;
        if (!(index in slots)) slots[index] = { current: initial };
        return slots[index];
      },
    },
    "next/link": "a",
    "@/components/ui/button": { Button: "button" },
    "@/components/ui/textarea": { Textarea: "textarea" },
    "../services/ticket-reply-api": api,
    "../services/ticket-detail-api": detail,
  });
  function render() {
    cursor = 0;
    return TicketReplyForm({ ticketNumber: "TCK-2026-00001", closed, onSent });
  }
  function children() { return render().props.children.flat().filter(Boolean); }
  return {
    render,
    field: () => children().find((node) => node.type === "textarea"),
    feedback: () => children().find((node) => node.props?.id === "reply-feedback").props.children,
    link: () => children().find((node) => node.type === "a"),
    refresh: () => children().find((node) => node.props?.children === "Refresh conversation").props.onClick(),
    draft(value) { this.field().props.onChange({ target: { value } }); },
    submit: () => render().props.onSubmit({ preventDefault() {} }),
  };
}

test("reply service trims Unicode input and sends the agreed cookie-authenticated request", async () => {
  let request;
  global.fetch = async (url, options) => { request = { url, ...options }; return new Response(null, { status: 201 }); };
  await api.sendClientReply("TCK-2026-00001", `  ${"😀".repeat(5000)}  `);
  assert.equal(request.url, "/api/tickets/TCK-2026-00001/messages");
  assert.equal(request.method, "POST");
  assert.equal(request.credentials, "same-origin");
  assert.equal(JSON.parse(request.body).body, "😀".repeat(5000));
});

test("invalid and closed replies never reach the network", async () => {
  global.fetch = () => { throw new Error("must not fetch"); };
  for (const value of ["   ", "x".repeat(5001), "hello\0there"]) {
    const form = harness(); form.draft(value); await form.submit();
    assert.match(form.feedback(), /1 to 5,000/);
    assert.equal(form.field().props.value, value);
  }
  const form = harness(async () => {}, true); form.draft("hello"); await form.submit();
  assert.equal(form.field().props.disabled, true);
});

test("failed sends keep drafts; verification uses another tab", async () => {
  for (const status of [400, 401, 404, 429, 500]) {
    global.fetch = async () => new Response(JSON.stringify({ error: "Invalid reply" }), { status });
    const form = harness(); form.draft("Keep this"); await form.submit();
    assert.equal(form.field().props.value, "Keep this");
    if (status === 401) {
      assert.equal(form.link().props.href, "/verify");
      assert.equal(form.link().props.target, "_blank");
    }
  }
});

test("uncertain send can refresh without losing the draft", async () => {
  global.fetch = async () => { throw new TypeError("offline"); };
  let refreshes = 0;
  const form = harness(async () => { refreshes++; });
  form.draft("Keep this"); await form.submit();
  assert.match(form.feedback(), /couldn't confirm/);
  await form.refresh();
  assert.equal(refreshes, 1);
  assert.equal(form.field().props.value, "Keep this");
});

test("confirmed save clears draft even when refresh needs verification", async () => {
  global.fetch = async () => new Response(null, { status: 201 });
  const form = harness(async () => { throw new detail.TicketDetailRequestError("unauthorized", 401); });
  form.draft("Saved"); await form.submit();
  assert.equal(form.field().props.value, "");
  assert.match(form.feedback(), /Reply sent/);
  assert.equal(form.link().props.target, "_blank");
});

test("concurrent submissions make one request and refresh once", async () => {
  let resolve, requests = 0, refreshes = 0;
  global.fetch = () => { requests++; return new Promise((done) => { resolve = done; }); };
  const form = harness(async () => { refreshes++; });
  form.draft("Saved");
  const pending = form.submit();
  await form.submit();
  resolve(new Response(null, { status: 201 }));
  await pending;
  assert.equal(requests, 1);
  assert.equal(refreshes, 1);
  assert.equal(form.field().props.value, "");
});

test("each message renders only its own signed-download controls in thread order", () => {
  const controls = loadTs("features/ticket-attachments/components/AttachmentDownloadControl.tsx");
  const helpers = loadTs("features/ticket-attachments/utils/format.ts");
  const { TicketMessageThread } = loadTs("features/client-ticket/components/ticket-message-thread.tsx", {
    "@/features/ticket-attachments": { ...controls, ...helpers },
  });
  const html = renderToStaticMarkup(React.createElement(TicketMessageThread, {
    messages: [
      { id: "first", body: "First reply", sender_type: "admin", created_at: "2026-12-02T01:00:00Z" },
      { id: "second", body: "Second reply", sender_type: "client", created_at: "2026-12-02T02:00:00Z" },
    ],
    attachments: [
      { id: "3e2f70f2-be91-4f09-8281-f06d24922e9c", message_id: "first", file_name: "admin.pdf", file_type: "application/pdf", file_size: 100 },
      { message_id: null, file_name: "submission.pdf", file_type: "application/pdf", file_size: 100 },
    ],
  }));
  const articles = html.match(/<article\b[\s\S]*?<\/article>/g);
  assert.equal(articles.length, 2);
  assert.match(articles[0], /First reply/);
  assert.match(articles[0], /admin.pdf/);
  assert.match(articles[0], /Get download link/);
  assert.match(articles[1], /Second reply/);
  assert.doesNotMatch(articles[1], /admin.pdf/);
  assert.doesNotMatch(html, /submission.pdf/);
});

test("retry after a lost response and empty refresh reuses the original request key", async () => {
  const keys = [];
  global.fetch = async (_url, options) => {
    keys.push(options.headers["Idempotency-Key"]);
    if (keys.length === 1) throw new TypeError("response lost while save is pending");
    return new Response(null, { status: 201 });
  };
  const form = harness(async () => {}); // The refresh may not see the pending insert yet.
  form.draft("Same reply");
  await form.submit();
  await form.refresh();
  await form.submit();
  assert.match(keys[0], /^[0-9a-f-]{36}$/);
  assert.equal(keys[1], keys[0]);
  form.draft("Same reply");
  await form.submit();
  assert.notEqual(keys[2], keys[0], "a new reply after confirmed success gets a new key");
});

test("rollout attachments with no matching message ID remain in the attachment panel", () => {
  const { groupTicketAttachments } = loadTs("features/ticket-attachments/utils/format.ts");
  const files = [
    { file_name: "original.pdf", message_id: null },
    { file_name: "unmatched.pdf", message_id: "missing-message-id" },
    { file_name: "matched.pdf", message_id: "known" },
  ];
  const grouped = groupTicketAttachments(files, new Set(["known"]));
  assert.deepEqual(grouped.submissionAttachments, files.slice(0, 2));
  assert.deepEqual(grouped.attachmentsByMessageId.get("known"), [files[2]]);
  assert.equal(grouped.attachmentsByMessageId.has("missing-message-id"), false);
});
