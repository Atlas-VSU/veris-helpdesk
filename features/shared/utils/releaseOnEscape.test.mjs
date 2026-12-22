import test from "node:test";
import assert from "node:assert/strict";
import { releaseOnEscape } from "./releaseOnEscape.ts";

test("Escape skips release when capture is absent", () => {
  releaseOnEscape({
    hasPointerCapture: () => false,
    releasePointerCapture: () => assert.fail("No capture to release"),
  }, 7);
});

test("Escape releases the active pointer capture", () => {
  const released = [];
  releaseOnEscape({
    hasPointerCapture: (id) => id === 7,
    releasePointerCapture: (id) => released.push(id),
  }, 7);
  assert.deepEqual(released, [7]);
});

test("Escape ignores stale pointer IDs", () => {
  assert.doesNotThrow(() => releaseOnEscape({
    hasPointerCapture: () => true,
    releasePointerCapture: () => { throw new DOMException("Invalid pointer id", "NotFoundError"); },
  }, 7));
});

test("Escape propagates unrelated exceptions", () => {
  const error = new DOMException("Unexpected failure", "InvalidStateError");
  assert.throws(() => releaseOnEscape({
    hasPointerCapture: () => true,
    releasePointerCapture: () => { throw error; },
  }, 7), (caught) => caught === error);
});
