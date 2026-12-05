/* eslint-disable @typescript-eslint/no-require-imports -- Standalone Node test runner. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { afterEach, test } = require("node:test");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { loadTs } = require("./helpers/load-ts.cjs");

const {
  AttachmentDownloadRequestError,
  fetchAttachmentDownloadUrl,
  getAttachmentDownloadErrorMessage,
} = loadTs("features/ticket-attachments/services/attachment-download-api.ts");

const {
  formatAttachmentSize,
  getAttachmentTypeLabel,
  groupTicketAttachments,
  isImageAttachmentType,
} = loadTs("features/ticket-attachments/utils/format.ts");

const {
  ACCEPTED_ATTACHMENT_INPUT_TYPES,
  MAX_ATTACHMENT_SIZE_BYTES,
  validateAttachmentFile,
} = loadTs("features/submit-ticket/attachment-validation.ts");

const { MULTIPLE_FILES_ERROR } = loadTs(
  "features/ticket-attachments/hooks/use-reply-attachment.ts",
);

const originalFetch = global.fetch;

test("client verification link is local to a failed download and clears on success", async () => {
  const slots = [];
  let cursor = 0;
  const { AttachmentDownloadControl } = loadTs("features/ticket-attachments/components/AttachmentDownloadControl.tsx", {
    react: {
      ...React,
      useEffect() {},
      useState(initial) {
        const index = cursor++;
        if (!(index in slots)) slots[index] = initial;
        return [slots[index], (next) => { slots[index] = typeof next === "function" ? next(slots[index]) : next; }];
      },
      useRef(initial) {
        const index = cursor++;
        if (!(index in slots)) slots[index] = { current: initial };
        return slots[index];
      },
    },
  });
  function render() {
    cursor = 0;
    return AttachmentDownloadControl({ audience: "client", signedUrlTtlMs: 0,
      attachment: { id: ATTACHMENT_ID, file_name: "file.pdf", file_type: "application/pdf", file_size: 10 } });
  }
  function nodes(node) {
    if (!node || typeof node !== "object") return [];
    return [node, ...[node.props?.children].flat(Infinity).flatMap(nodes)];
  }
  global.fetch = async () => new Response(null, { status: 401 });
  await nodes(render()).find((node) => node.type === "button").props.onClick();
  await new Promise((resolve) => setImmediate(resolve));
  assert.ok(nodes(render()).some((node) => node.props?.href === "/verify"));
  global.fetch = async () => new Response(JSON.stringify({ data: {
    id: ATTACHMENT_ID, url: "https://storage.example/file", file_name: "file.pdf", file_type: "application/pdf", file_size: 10,
  } }));
  await nodes(render()).find((node) => node.type === "button").props.onClick();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(nodes(render()).some((node) => node.props?.href === "/verify"), false);
  assert.ok(nodes(render()).some((node) => node.props?.href === "https://storage.example/file"));
});

afterEach(() => {
  global.fetch = originalFetch;
});

const ATTACHMENT_ID = "3e2f70f2-be91-4f09-8281-f06d24922e9c";
const MESSAGE_ID = "17151769-2598-45ec-99f5-141279c288a1";

const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
const JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00]);
const PDF_BYTES = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);

function loadPickerModule() {
  return loadTs("features/ticket-attachments/components/ReplyAttachmentPicker.tsx", {
    "next/image": function MockImage({ src, alt, ...props }) {
      return React.createElement("img", { src, alt, ...props });
    },
  });
}

function loadDownloadComponents() {
  return loadTs("features/ticket-attachments/components/AttachmentDownloadControl.tsx");
}

test("fetchAttachmentDownloadUrl requests signed link with private no-store options", async () => {
  const calls = [];
  const expected = {
    id: ATTACHMENT_ID,
    file_name: "refund-confirmation.pdf",
    file_type: "application/pdf",
    file_size: 24576,
    url: "https://storage.example/signed/refund-confirmation.pdf?token=abc",
  };

  global.fetch = async (url, init) => {
    calls.push({ url, init });
    return Response.json({ data: expected });
  };

  const result = await fetchAttachmentDownloadUrl(ATTACHMENT_ID);

  assert.deepEqual(result, expected);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, `/api/attachments/${ATTACHMENT_ID}`);
  assert.equal(calls[0].init.method, "GET");
  assert.equal(calls[0].init.credentials, "same-origin");
  assert.equal(calls[0].init.cache, "no-store");
});

test("fetchAttachmentDownloadUrl rejects non-UUID attachment IDs before fetching", async () => {
  let called = false;
  global.fetch = async () => {
    called = true;
    return Response.json({});
  };

  await assert.rejects(
    fetchAttachmentDownloadUrl("not-a-uuid"),
    (error) =>
      error instanceof AttachmentDownloadRequestError &&
      error.kind === "unavailable" &&
      error.status === 400,
  );
  assert.equal(called, false);
});

test("fetchAttachmentDownloadUrl maps documented HTTP error statuses", async (t) => {
  const cases = [
    { status: 400, kind: "unavailable" },
    { status: 401, kind: "unauthorized" },
    { status: 404, kind: "unavailable" },
    { status: 500, kind: "server" },
  ];

  for (const { status, kind } of cases) {
    await t.test(`${status} maps to ${kind}`, async () => {
      global.fetch = async () => Response.json({ error: "Failure" }, { status });

      await assert.rejects(
        fetchAttachmentDownloadUrl(ATTACHMENT_ID),
        (error) =>
          error instanceof AttachmentDownloadRequestError &&
          error.kind === kind &&
          error.status === status,
      );
    });
  }
});

test("fetchAttachmentDownloadUrl rejects malformed payloads and unsafe URL protocols", async (t) => {
  await t.test("malformed 200 payload", async () => {
    global.fetch = async () => Response.json({ data: { id: ATTACHMENT_ID } });

    await assert.rejects(
      fetchAttachmentDownloadUrl(ATTACHMENT_ID),
      (error) =>
        error instanceof AttachmentDownloadRequestError &&
        error.kind === "server" &&
        error.status === 200,
    );
  });

  await t.test("javascript: URL is rejected", async () => {
    global.fetch = async () =>
      Response.json({
        data: {
          id: ATTACHMENT_ID,
          file_name: "invoice.pdf",
          file_type: "application/pdf",
          file_size: 1024,
          url: "javascript:alert(1)",
        },
      });

    await assert.rejects(
      fetchAttachmentDownloadUrl(ATTACHMENT_ID),
      (error) =>
        error instanceof AttachmentDownloadRequestError &&
        error.kind === "server" &&
        error.status === 200,
    );
  });
});

test("fetchAttachmentDownloadUrl distinguishes network failures and AbortError", async (t) => {
  await t.test("network failure", async () => {
    global.fetch = async () => {
      throw new TypeError("Failed to fetch");
    };

    await assert.rejects(
      fetchAttachmentDownloadUrl(ATTACHMENT_ID),
      (error) => error instanceof AttachmentDownloadRequestError && error.kind === "network",
    );
  });

  await t.test("AbortError propagates without wrapping", async () => {
    global.fetch = async () => {
      throw new DOMException("The operation was aborted", "AbortError");
    };

    await assert.rejects(
      fetchAttachmentDownloadUrl(ATTACHMENT_ID),
      (error) => error instanceof Error && error.name === "AbortError",
    );
  });
});

test("getAttachmentDownloadErrorMessage tailors 401 guidance by audience", () => {
  assert.match(getAttachmentDownloadErrorMessage("unauthorized", "admin"), /admin session/i);
  assert.match(getAttachmentDownloadErrorMessage("unauthorized", "client"), /verify your email/i);
  assert.match(getAttachmentDownloadErrorMessage("unavailable"), /request the link again/i);
  assert.match(getAttachmentDownloadErrorMessage("missing_id"), /not available yet/i);
});

test("attachment formatters and message grouping helpers behave consistently", () => {
  assert.equal(formatAttachmentSize(0), "0 B");
  assert.equal(formatAttachmentSize(512), "512 B");
  assert.equal(formatAttachmentSize(1536), "1.5 KB");
  assert.equal(formatAttachmentSize(24576), "24 KB");
  assert.equal(formatAttachmentSize(2 * 1024 * 1024), "2.0 MB");

  assert.equal(getAttachmentTypeLabel("image/jpeg"), "JPG");
  assert.equal(getAttachmentTypeLabel("image/png"), "PNG");
  assert.equal(getAttachmentTypeLabel("application/pdf"), "PDF");
  assert.equal(getAttachmentTypeLabel("text/plain"), "PLAIN");

  assert.equal(isImageAttachmentType("image/png"), true);
  assert.equal(isImageAttachmentType("application/pdf"), false);

  const original = {
    id: "cf101adb-d35d-4052-a418-6c359189156a",
    message_id: null,
    file_name: "statement.pdf",
    file_type: "application/pdf",
    file_size: 32768,
  };
  const replyFile = {
    id: ATTACHMENT_ID,
    message_id: MESSAGE_ID,
    file_name: "refund-confirmation.pdf",
    file_type: "application/pdf",
    file_size: 24576,
  };

  const grouped = groupTicketAttachments([original, replyFile]);
  assert.deepEqual(grouped.submissionAttachments, [original]);
  assert.deepEqual(grouped.attachmentsByMessageId.get(MESSAGE_ID), [replyFile]);
});

test("shared attachment validation rules enforce JPG/PNG/PDF, 10 MB limit, and signatures", async () => {
  assert.equal(ACCEPTED_ATTACHMENT_INPUT_TYPES, "image/jpeg,image/png,application/pdf");

  const empty = new File([], "empty.pdf", { type: "application/pdf" });
  assert.equal(
    await validateAttachmentFile(empty),
    "The selected file is empty. Please choose a valid JPG, PNG, or PDF file.",
  );

  const oversized = new File([new Uint8Array(MAX_ATTACHMENT_SIZE_BYTES + 1)], "huge.png", {
    type: "image/png",
  });
  assert.equal(await validateAttachmentFile(oversized), "File size exceeds the 10 MB limit.");

  const unsupported = new File(["notes"], "notes.txt", { type: "text/plain" });
  assert.equal(await validateAttachmentFile(unsupported), "Please upload a JPG, PNG, or PDF file.");

  const spoofed = new File(["plain text"], "spoof.pdf", { type: "application/pdf" });
  assert.equal(
    await validateAttachmentFile(spoofed),
    "The file contents do not match its declared type.",
  );

  assert.equal(
    await validateAttachmentFile(new File([JPEG_BYTES], "photo.jpg", { type: "image/jpeg" })),
    null,
  );
  assert.equal(
    await validateAttachmentFile(new File([PNG_BYTES], "screen.png", { type: "image/png" })),
    null,
  );
  assert.equal(
    await validateAttachmentFile(new File([PDF_BYTES], "refund.pdf", { type: "application/pdf" })),
    null,
  );
});

test("getSingleFileFromList rejects multi-file drops and keeps single-file selections", () => {
  const { getSingleFileFromList } = loadPickerModule();
  const first = new File([PDF_BYTES], "first.pdf", { type: "application/pdf" });
  const second = new File([PNG_BYTES], "second.png", { type: "image/png" });

  assert.equal(MULTIPLE_FILES_ERROR, "Choose one file at a time");
  assert.deepEqual(getSingleFileFromList(null), { status: "empty" });
  assert.deepEqual(getSingleFileFromList([]), { status: "empty" });
  assert.deepEqual(getSingleFileFromList([first]), { status: "single", file: first });
  assert.deepEqual(getSingleFileFromList([first, second]), { status: "multiple" });
});

test("ReplyAttachmentPicker renders accessible empty, selected, disabled, and error states", () => {
  const { ReplyAttachmentPicker } = loadPickerModule();

  const emptyHtml = renderToStaticMarkup(
    React.createElement(ReplyAttachmentPicker, {
      value: null,
      onChange: () => {},
    }),
  );
  assert.match(
    emptyHtml,
    /<input[^>]*type="file"[^>]*tabindex="-1"[^>]*accept="image\/jpeg,image\/png,application\/pdf"/,
  );
  assert.match(emptyHtml, /name="attachment"/);
  assert.match(emptyHtml, /aria-invalid="false"/);
  assert.match(emptyHtml, /<button[^>]*type="button"[^>]*>[\s\S]*Attach file<\/span><\/button>/);
  assert.match(emptyHtml, /JPG, PNG, or PDF · up to 10 MB/);

  const selectedFile = new File([PDF_BYTES], "refund-confirmation.pdf", {
    type: "application/pdf",
  });
  const selectedHtml = renderToStaticMarkup(
    React.createElement(ReplyAttachmentPicker, {
      value: selectedFile,
      onChange: () => {},
    }),
  );
  assert.match(selectedHtml, /refund-confirmation\.pdf/);
  assert.match(selectedHtml, /PDF · 8 B/);
  assert.match(selectedHtml, /Replace<span class="sr-only"> refund-confirmation\.pdf<\/span>/);
  assert.match(selectedHtml, /Remove<span class="sr-only"> refund-confirmation\.pdf<\/span>/);

  const errorHtml = renderToStaticMarkup(
    React.createElement(ReplyAttachmentPicker, {
      value: null,
      onChange: () => {},
      externalError: "Please upload a JPG, PNG, or PDF file.",
    }),
  );
  assert.match(errorHtml, /aria-invalid="true"/);
  assert.match(errorHtml, /role="alert"[^>]*>[\s\S]*Please upload a JPG, PNG, or PDF file\./);
  assert.match(errorHtml, /Choose another file/);

  const disabledHtml = renderToStaticMarkup(
    React.createElement(ReplyAttachmentPicker, {
      value: null,
      onChange: () => {},
      disabled: true,
    }),
  );
  assert.match(disabledHtml, /Attachments are disabled for this reply\./);
  assert.match(disabledHtml, /<button[^>]*type="button"[^>]*disabled=""/);
});

test("AttachmentDownloadControl and AttachmentDownloadList render authorized and unavailable states", () => {
  const { AttachmentDownloadControl, AttachmentDownloadList } = loadDownloadComponents();

  const controlSource = fs.readFileSync(
    path.resolve(
      __dirname,
      "../features/ticket-attachments/components/AttachmentDownloadControl.tsx",
    ),
    "utf8",
  );
  assert.equal(
    controlSource.includes("window.open("),
    false,
    "AttachmentDownloadControl should render a clickable anchor link instead of calling window.open()",
  );
  assert.match(controlSource, /target="_blank"/);
  assert.match(controlSource, /rel="noopener noreferrer"/);

  const attachment = {
    id: ATTACHMENT_ID,
    message_id: MESSAGE_ID,
    file_name: "refund-confirmation.pdf",
    file_type: "application/pdf",
    file_size: 24576,
  };

  const cardHtml = renderToStaticMarkup(
    React.createElement(AttachmentDownloadControl, {
      attachment,
      audience: "admin",
    }),
  );
  assert.match(cardHtml, /refund-confirmation\.pdf/);
  assert.match(cardHtml, /PDF · 24 KB/);
  assert.match(
    cardHtml,
    /<button[^>]*type="button"[^>]*>[\s\S]*Get download link<span class="sr-only"> for refund-confirmation\.pdf<\/span>/,
  );
  assert.match(cardHtml, /role="alert"/);
  assert.match(cardHtml, /role="status"/);

  const missingIdHtml = renderToStaticMarkup(
    React.createElement(AttachmentDownloadControl, {
      attachment: {
        file_name: "legacy-file.pdf",
        file_type: "application/pdf",
        file_size: 1024,
      },
      variant: "compact",
      audience: "client",
    }),
  );
  assert.match(missingIdHtml, /legacy-file\.pdf/);
  assert.match(missingIdHtml, /Link unavailable/);
  assert.doesNotMatch(missingIdHtml, /Get download link/);

  const listHtml = renderToStaticMarkup(
    React.createElement(AttachmentDownloadList, {
      attachments: [attachment],
      ariaLabel: "Message attachments",
      variant: "compact",
    }),
  );
  assert.match(listHtml, /<ul role="list" aria-label="Message attachments"/);
  assert.match(listHtml, /<li[^>]*>[\s\S]*refund-confirmation\.pdf[\s\S]*<\/li>/);

  const emptyListHtml = renderToStaticMarkup(
    React.createElement(AttachmentDownloadList, {
      attachments: [],
      emptyMessage: "No attachments were included with this ticket.",
    }),
  );
  assert.match(emptyListHtml, /No attachments were included with this ticket\./);
});
