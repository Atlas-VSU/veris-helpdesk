/* eslint-disable @typescript-eslint/no-require-imports -- Standalone Node test runner. */
const assert = require("node:assert/strict");
const { test } = require("node:test");
const { loadTs } = require("./helpers/load-ts.cjs");

function createHookHarness(useRouter) {
  const slots = [];
  let cursor = 0;
  let currentEffects = [];

  function dependenciesMatch(previous, next) {
    return (
      previous &&
      next &&
      previous.length === next.length &&
      previous.every((dependency, index) =>
        Object.is(dependency, next[index]),
      )
    );
  }

  const react = {
    useState(initialValue) {
      const index = cursor++;
      const slot = slots[index] ?? (slots[index] = { value: initialValue });
      return [
        slot.value,
        (nextValue) => {
          slot.value =
            typeof nextValue === "function" ? nextValue(slot.value) : nextValue;
        },
      ];
    },
    useRef(initialValue) {
      const index = cursor++;
      const slot = slots[index] ?? (slots[index] = { current: initialValue });
      return slot;
    },
    useCallback(callback, dependencies) {
      const index = cursor++;
      const slot = slots[index];
      if (slot && dependenciesMatch(slot.dependencies, dependencies)) {
        return slot.callback;
      }
      slots[index] = { callback, dependencies };
      return callback;
    },
    useEffect(effect, dependencies) {
      const index = cursor++;
      const slot = slots[index];
      if (slot && dependenciesMatch(slot.dependencies, dependencies)) return;

      currentEffects.push(() => {
        slot?.cleanup?.();
        const cleanup = effect();
        slots[index] = { cleanup, dependencies };
      });
    },
  };

  return {
    react,
    render(hook) {
      cursor = 0;
      currentEffects = [];
      const result = hook();
      currentEffects.forEach((runEffect) => runEffect());
      return result;
    },
    useRouter,
  };
}

function deferred() {
  let resolve;
  const promise = new Promise((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

async function assertStaleRefreshDoesNotUndo(actionName) {
  const originalWindow = global.window;
  global.window = {
    addEventListener() {},
    removeEventListener() {},
  };

  try {
    const notification = {
      id: "50165ed7-7cdf-4de9-a64f-9368a30b1238",
      message: "Client replied to TCK-2026-00001.",
      is_read: false,
      created_at: "2026-11-26T03:30:01Z",
      ticket_number: "TCK-2026-00001",
    };
    const staleRequest = deferred();
    let listRequestCount = 0;
    const router = { replace() {}, refresh() {} };
    const harness = createHookHarness(() => router);
    const mocks = {
      react: harness.react,
      "next/navigation": { useRouter: harness.useRouter },
      "@/features/admin/services/notifications-api": {
        fetchAdminNotifications() {
          listRequestCount += 1;
          return listRequestCount === 1
            ? Promise.resolve([notification])
            : staleRequest.promise;
        },
        markNotificationAsRead: async () => ({
          ...notification,
          is_read: true,
        }),
        deleteNotificationById: async () => {},
      },
      "@/features/admin/utils/dashboard": {
        ADMIN_DASHBOARD_REFRESH_EVENT: "admin-dashboard-refresh",
      },
    };
    const { useAdminNotifications } = loadTs(
      "features/admin/hooks/use-admin-notifications.ts",
      mocks,
    );

    let result = harness.render(useAdminNotifications);
    await new Promise(setImmediate);
    result = harness.render(useAdminNotifications);
    assert.equal(result.state.kind, "ready");
    assert.equal(result.state.notifications.length, 1);

    result.refresh();
    result = harness.render(useAdminNotifications);
    assert.equal(listRequestCount, 2);

    await result[actionName](notification.id);
    result = harness.render(useAdminNotifications);

    staleRequest.resolve([notification]);
    await new Promise(setImmediate);
    result = harness.render(useAdminNotifications);

    assert.equal(result.state.kind, "ready");
    assert.equal(result.state.isRefreshing, false);
    if (actionName === "deleteNotification") {
      assert.deepEqual(result.state.notifications, []);
    } else {
      assert.equal(result.state.notifications.length, 1);
      assert.equal(result.state.notifications[0].is_read, true);
    }
  } finally {
    if (originalWindow === undefined) delete global.window;
    else global.window = originalWindow;
  }
}

test("a stale refresh cannot restore a notification after it is deleted", async () => {
  await assertStaleRefreshDoesNotUndo("deleteNotification");
});

test("a stale refresh cannot mark a notification unread after it is read", async () => {
  await assertStaleRefreshDoesNotUndo("markAsRead");
});
