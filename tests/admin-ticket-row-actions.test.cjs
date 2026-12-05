/* eslint-disable @typescript-eslint/no-require-imports -- Standalone Node test runner. */
const assert = require("node:assert/strict");
const { test } = require("node:test");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { loadTs } = require("./helpers/load-ts.cjs");

const ticket = {
  id: "00000000-0000-0000-0000-000000000001",
  ticket_number: "TCK-2026-00001", full_name: "Test Client", email: "client@example.com",
  user_type: "subscriber", service: "Billing", subject: "Connection issue",
  description: "Connection drops", priority: "high", status: "open", consent_given: true,
  created_at: "2026-10-01T00:00:00Z", updated_at: "2026-10-01T00:00:00Z",
};

function MockLink({ href, children, ...props }) {
  return React.createElement("a", { href, ...props }, children);
}

// Renders each Base UI menu part as a plain element. A `render` element (the
// Next.js Link) is used as the item's element, like Base UI does.
function menuMock() {
  const part = (tag) => ({ children, render, ...props }) => (render
    ? React.cloneElement(render, props, children)
    : React.createElement(tag, props, children));
  return {
    Menu: {
      Root: ({ children }) => React.createElement("div", { "data-menu": "root" }, children),
      Trigger: part("button"),
      Portal: ({ children }) => React.createElement(React.Fragment, null, children),
      Positioner: part("div"),
      Popup: part("div"),
      LinkItem: part("a"),
    },
  };
}

function loadActions() {
  return loadTs("features/admin-tickets/components/TicketRowActions.tsx", {
    "next/link": MockLink,
    "@base-ui/react/menu": menuMock(),
  });
}

test("row action menu has a labelled trigger and a View item for the ticket", () => {
  const { TicketRowActions } = loadActions();
  const html = renderToStaticMarkup(React.createElement(TicketRowActions, { ticketNumber: ticket.ticket_number }));

  assert.match(html, /<button[^>]*aria-label="Actions for ticket TCK-2026-00001"/);
  assert.match(html, /<a[^>]*href="\/admin\/tickets\/TCK-2026-00001"[^>]*>[\s\S]*View[\s\S]*<\/a>/);
});

test("row actions are a list so more actions can be added later", () => {
  const { getTicketRowActions } = loadActions();
  assert.deepEqual(
    getTicketRowActions("TCK-2026-00001").map(({ key, label, href }) => ({ key, label, href })),
    [{ key: "view", label: "View", href: "/admin/tickets/TCK-2026-00001" }],
  );
});

test("each ticket row ends with the action menu and the subject link still works", () => {
  const { TicketRow } = loadTs("features/admin-tickets/components/TicketRow.tsx", {
    "next/link": MockLink,
    "./StatusBadge": { StatusBadge: () => null },
    "./PriorityBadge": { PriorityBadge: () => null },
    "../utils/format": loadTs("features/admin-tickets/utils/format.ts"),
    "./TicketRowActions": {
      TicketRowActions: ({ ticketNumber }) => React.createElement("span", { "data-actions": ticketNumber }),
    },
  });
  const html = renderToStaticMarkup(React.createElement("table", null, React.createElement("tbody", null,
    React.createElement(TicketRow, { ticket, isSelected: false, onSelectChange: () => {} }))));

  assert.match(html, /href="\/admin\/tickets\/TCK-2026-00001"/);
  assert.match(html, /<td[^>]*><span data-actions="TCK-2026-00001"><\/span><\/td><\/tr>/);
});
