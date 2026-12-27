/* eslint-disable @typescript-eslint/no-require-imports -- Standalone Node test runner. */
const assert = require("node:assert/strict");
const { test } = require("node:test");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { loadTs } = require("./helpers/load-ts.cjs");

function MockLink({ href, children, replace, ...props }) {
  if (href.startsWith("#section-")) assert.equal(replace, true);
  return React.createElement("a", { href, ...props }, children);
}

// Renders each Base UI dialog part as a plain element so the markup can be checked.
function dialogMock() {
  const part = (tag) => ({ children, render, ...props }) => {
    void render;
    return React.createElement(tag, props, children);
  };
  return {
    Dialog: {
      Root: ({ children }) => React.createElement("div", { "data-dialog": "root" }, children),
      Trigger: part("button"),
      Portal: ({ children }) => React.createElement(React.Fragment, null, children),
      Backdrop: part("div"),
      Popup: part("div"),
      Title: part("h2"),
      Close: part("button"),
    },
  };
}

test("privacy page offers a back button instead of a Submit Ticket link", () => {
  const { default: PrivacyPage } = loadTs("app/(public)/privacy/page.tsx", {
    "next/link": MockLink,
    "@/features/shared": { CompactIntro: ({ title }) => React.createElement("h1", null, title) },
    "@/features/privacy/components/privacy-back-button": {
      PrivacyBackButton: ({ children }) => React.createElement("button", { "data-back": "true" }, children),
    },
  });
  const html = renderToStaticMarkup(React.createElement(PrivacyPage));

  assert.match(html, /<h1[^>]*>Privacy <span>Policy<\/span><\/h1>/);
  for (const [, target] of html.matchAll(/href="#(section-\d+)"/g)) {
    assert.ok(html.includes(`id="${target}"`));
  }
  assert.match(html, /href="#section-1"/);
  assert.match(html, /data-back="true"[^>]*>Go back<\/button>/);
  assert.doesNotMatch(html, /href="\/submit-ticket"/);
});

test("back button returns to the previous page, or home when there is none", () => {
  const { returnToPreviousPage } = loadTs("features/privacy/components/privacy-back-button.tsx", {
    "next/navigation": { useRouter: () => ({}) },
  });
  const calls = [];
  const router = { back: () => calls.push(["back"]), push: (href) => calls.push(["push", href]) };

  returnToPreviousPage(router, 3);
  returnToPreviousPage(router, 1);

  assert.deepEqual(calls, [["back"], ["push", "/"]]);
});

test("privacy policy dialog shows the full policy without leaving the page", () => {
  const { PrivacyPolicyDialog } = loadTs("features/privacy/components/privacy-policy-dialog.tsx", {
    "@base-ui/react/dialog": dialogMock(),
  });
  const html = renderToStaticMarkup(React.createElement(PrivacyPolicyDialog));

  assert.match(html, /<button[^>]*>Privacy Policy<\/button>/);
  assert.match(html, /<h2[^>]*>Privacy Policy<\/h2>/);
  assert.match(html, /Information we collect/);
  assert.match(html, /Retention and your choices/);
  assert.doesNotMatch(html, /href="\/privacy"/);
});

test("submit ticket consent opens the policy dialog instead of linking away", () => {
  const source = require("node:fs").readFileSync(
    require("node:path").join(__dirname, "../features/submit-ticket/components/ticket-form.tsx"),
    "utf8",
  );
  assert.match(source, /<PrivacyPolicyDialog \/>/);
  assert.doesNotMatch(source, /href="\/privacy"/);
});
