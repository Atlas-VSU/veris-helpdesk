/* eslint-disable @typescript-eslint/no-require-imports -- Standalone Node test runner. */
const assert = require("node:assert/strict");
const { test } = require("node:test");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { loadTs } = require("./helpers/load-ts.cjs");

function MockLink({ href, children, ...props }) {
  return React.createElement("a", { href, ...props }, children);
}

function navigationMock() {
  return {
    redirect: (url) => {
      throw Object.assign(new Error("NEXT_REDIRECT"), { redirectUrl: url });
    },
    notFound: () => {
      throw new Error("NEXT_NOT_FOUND");
    },
  };
}

test("/admin goes to the admin dashboard", () => {
  const { default: AdminIndexPage } = loadTs("app/admin/page.tsx", { "next/navigation": navigationMock() });
  assert.throws(() => AdminIndexPage(), (error) => error.redirectUrl === "/admin/dashboard");
});

test("unknown admin pages show the admin not-found page", () => {
  const { default: MissingAdminPage } = loadTs("app/admin/(protected)/[...missing]/page.tsx", {
    "next/navigation": navigationMock(),
  });
  assert.throws(() => MissingAdminPage(), { message: "NEXT_NOT_FOUND" });
});

test("admin not-found page returns to the dashboard, not the public home page", () => {
  const { default: AdminNotFound } = loadTs("app/admin/(protected)/not-found.tsx", { "next/link": MockLink });
  const html = renderToStaticMarkup(React.createElement(AdminNotFound));
  assert.match(html, /href="\/admin\/dashboard"[^>]*>Back to dashboard<\/a>/);
  assert.doesNotMatch(html, /href="\/"/);
});
