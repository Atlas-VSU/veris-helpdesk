/* eslint-disable @typescript-eslint/no-require-imports -- Standalone Node test runner. */
const assert = require("node:assert/strict");
const { test } = require("node:test");
const jwt = require("jsonwebtoken");
const { loadTs } = require("./helpers/load-ts.cjs");

// Mimics next/navigation's redirect, which stops rendering by throwing.
function navigationMock() {
  return {
    redirect: (url) => {
      throw Object.assign(new Error("NEXT_REDIRECT"), { redirectUrl: url });
    },
  };
}

async function redirectTarget(render) {
  try {
    await render();
  } catch (error) {
    if (error.message === "NEXT_REDIRECT") return error.redirectUrl;
    throw error;
  }
  return null;
}

function loadVerifyPage(email) {
  return loadTs("app/(public)/verify/page.tsx", {
    "next/navigation": navigationMock(),
    "@/lib/client-auth": { getClientEmail: async () => email },
    "@/features/tickets/components/email-verification-flow": { EmailVerificationFlow: () => null },
  }).default;
}

function loadTicketsPage(email) {
  return loadTs("app/(public)/tickets/page.tsx", {
    "next/navigation": navigationMock(),
    "@/lib/client-auth": { getClientEmail: async () => email },
    "@/features/tickets/components/client-tickets-list": { ClientTicketsList: () => null },
  }).default;
}

test("verify page sends an already verified client straight to their tickets", async () => {
  const VerifyPage = loadVerifyPage("client@example.com");
  assert.equal(await redirectTarget(() => VerifyPage()), "/tickets");
});

test("verify page shows the verification flow when there is no session", async () => {
  const VerifyPage = loadVerifyPage(null);
  assert.equal(await redirectTarget(() => VerifyPage()), null);
});

test("tickets page sends a client without a session to verification", async () => {
  const TicketsPage = loadTicketsPage(null);
  assert.equal(await redirectTarget(() => TicketsPage()), "/verify");
});

test("tickets page renders the list for a verified client", async () => {
  const TicketsPage = loadTicketsPage("client@example.com");
  assert.equal(await redirectTarget(() => TicketsPage()), null);
});

test("client sessions last 7 days", (t) => {
  const original = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "client-session-test-secret";
  t.after(() => {
    if (original === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = original;
  });
  const { CLIENT_SESSION_SECONDS, signClientToken } = loadTs("lib/client-token.ts");
  const sevenDays = 7 * 24 * 60 * 60;
  assert.equal(CLIENT_SESSION_SECONDS, sevenDays);
  const payload = jwt.decode(signClientToken("client@example.com"));
  assert.equal(payload.exp - payload.iat, sevenDays);
});
