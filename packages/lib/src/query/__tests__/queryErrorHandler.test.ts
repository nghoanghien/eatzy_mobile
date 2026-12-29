import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  handleGlobalQueryError,
  setGlobalErrorNotifier,
  resetGlobalErrorNotifier,
} from "../queryClient";

describe("handleGlobalQueryError - TanStack Query Centralized Error Handler", () => {
  let capturedMessages: string[] = [];

  beforeEach(() => {
    capturedMessages = [];
    setGlobalErrorNotifier((msg) => {
      capturedMessages.push(msg);
    });
  });

  afterEach(() => {
    resetGlobalErrorNotifier();
  });

  it("should trigger toast for unhandled mutation error", () => {
    const error = { response: { status: 500 } };
    const handled = handleGlobalQueryError(error, undefined, { isQuery: false });

    assert.equal(handled, true);
    assert.equal(capturedMessages.length, 1);
    assert.equal(capturedMessages[0], "Something went wrong on the server. We are working on it.");
  });

  it("should skip toast when meta.skipGlobalError is true", () => {
    const error = { response: { status: 500 } };
    const handled = handleGlobalQueryError(error, { skipGlobalError: true }, { isQuery: false });

    assert.equal(handled, false);
    assert.equal(capturedMessages.length, 0);
  });

  it("should use meta.errorMessage override if provided", () => {
    const error = { response: { status: 500 } };
    const handled = handleGlobalQueryError(
      error,
      { errorMessage: "Không thể cập nhật hồ sơ quán lúc này." },
      { isQuery: false }
    );

    assert.equal(handled, true);
    assert.equal(capturedMessages.length, 1);
    assert.equal(capturedMessages[0], "Không thể cập nhật hồ sơ quán lúc này.");
  });

  it("should ignore canceled requests", () => {
    const cancelErr = { name: "CanceledError" };
    const handled = handleGlobalQueryError(cancelErr, undefined, { isQuery: false });

    assert.equal(handled, false);
    assert.equal(capturedMessages.length, 0);
  });

  it("should ignore paused mutations (e.g. offline queue waiting for network)", () => {
    const offlineErr = { code: "ERR_NETWORK" };
    const handled = handleGlobalQueryError(offlineErr, undefined, { isQuery: false, isPaused: true });

    assert.equal(handled, false);
    assert.equal(capturedMessages.length, 0);
  });

  it("should ignore background query errors (auto-refetch, window focus)", () => {
    const queryErr = { response: { status: 500 } };
    const handled = handleGlobalQueryError(queryErr, undefined, { isQuery: true });

    assert.equal(handled, false);
    assert.equal(capturedMessages.length, 0);
  });

  it("should trigger toast for user-initiated queries (e.g. pull-to-refresh with meta.isUserInitiated)", () => {
    const queryErr = { response: { status: 404 } };
    const handled = handleGlobalQueryError(queryErr, { isUserInitiated: true }, { isQuery: true });

    assert.equal(handled, true);
    assert.equal(capturedMessages.length, 1);
    assert.equal(capturedMessages[0], "The requested data was not found.");
  });
});
