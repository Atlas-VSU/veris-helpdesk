/* eslint-disable @typescript-eslint/no-require-imports -- Standalone Node test runner. */
const assert = require("node:assert/strict");
const { test } = require("node:test");
const { loadTs } = require("./helpers/load-ts.cjs");

test("mobile admin menu omits the Settings link until its page exists", () => {
  const { AdminMobileHeader } = loadTs(
    "features/admin/components/AdminMobileHeader.tsx",
    {
      react: { useState: (value) => [value, () => {}] },
      "next/link": () => null,
      "next/navigation": { usePathname: () => "/admin/dashboard" },
      "lucide-react": { Menu: "svg", X: "svg" },
      "@/components/ui/avatar": {
        Avatar: "div",
        AvatarFallback: "div",
        AvatarImage: "img",
      },
      "@/components/ui/drawer": {
        Drawer: "div",
        DrawerContent: "div",
        DrawerHeader: "div",
        DrawerTitle: "div",
        DrawerTrigger: "button",
      },
      "@/lib/utils": { cn: (...classes) => classes.filter(Boolean).join(" ") },
      "./AdminSidebar": { ADMIN_NAV_ITEMS: [] },
      "./AdminLogoutButton": { AdminLogoutButton: "button" },
    },
  );

  const tree = AdminMobileHeader();
  const links = [];
  function collectLinks(node) {
    if (Array.isArray(node)) {
      node.forEach(collectLinks);
      return;
    }
    if (!node || typeof node !== "object" || !node.props) return;
    if (node.props.href) links.push(node.props.href);
    collectLinks(node.props.children);
  }
  collectLinks(tree);

  assert.equal(links.includes("/admin/settings"), false);
});

test("Escape in the logout dialog does not propagate to close the mobile drawer", () => {
  const icon = () => null;
  const { AdminLogoutButton } = loadTs(
    "features/admin/components/AdminLogoutButton.tsx",
    {
      react: {
        useEffect() {},
        useId: () => "logout-dialog",
        useRef: () => ({ current: null }),
        useState: (value) => [value, () => {}],
      },
      "next/navigation": { useRouter: () => ({ replace() {}, refresh() {} }) },
      "lucide-react": {
        AlertCircle: icon,
        Loader2: icon,
        LogOut: icon,
        X: icon,
      },
      "@/components/ui/button": { Button: "button" },
      "@/lib/utils": { cn: (...classes) => classes.filter(Boolean).join(" ") },
    },
  );

  const tree = AdminLogoutButton({});
  let dialog;
  function findDialog(node) {
    if (Array.isArray(node)) {
      node.forEach(findDialog);
      return;
    }
    if (!node || typeof node !== "object" || !node.props) return;
    if (node.type === "dialog") dialog = node;
    findDialog(node.props.children);
  }
  findDialog(tree);
  assert.ok(dialog);

  let stopped = false;
  dialog.props.onKeyDown({
    key: "Escape",
    stopPropagation() {
      stopped = true;
    },
  });
  assert.equal(stopped, true);
});
