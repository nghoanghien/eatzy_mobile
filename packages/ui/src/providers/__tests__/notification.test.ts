import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  sanitizeToastMessage,
  shouldDeduplicate,
  resetToastDeduplication,
  createNotifyFacade,
  type ToastBackend,
  type HapticBackend,
} from "../notificationLogic";

describe("Notification Facade & Deduplication Logic", () => {
  let toastCalls: { type: string; message: string; options?: any }[] = [];
  let hapticCalls: string[] = [];

  const mockToastBackend: ToastBackend = {
    success: (msg, opts) => {
      toastCalls.push({ type: "success", message: msg, options: opts });
      return `toast-success-${toastCalls.length}`;
    },
    error: (msg, opts) => {
      toastCalls.push({ type: "error", message: msg, options: opts });
      return `toast-error-${toastCalls.length}`;
    },
    warning: (msg, opts) => {
      toastCalls.push({ type: "warning", message: msg, options: opts });
      return `toast-warning-${toastCalls.length}`;
    },
    info: (msg, opts) => {
      toastCalls.push({ type: "info", message: msg, options: opts });
      return `toast-info-${toastCalls.length}`;
    },
    promise: (promise, opts) => {
      toastCalls.push({ type: "promise", message: opts.loading, options: opts });
      return "toast-promise-1";
    },
    dismiss: (id) => {
      toastCalls.push({ type: "dismiss", message: String(id) });
    },
  };

  const mockHapticBackend: HapticBackend = {
    success: () => hapticCalls.push("success"),
    error: () => hapticCalls.push("error"),
    warning: () => hapticCalls.push("warning"),
    light: () => hapticCalls.push("light"),
  };

  const notify = createNotifyFacade(mockToastBackend, mockHapticBackend);

  beforeEach(() => {
    resetToastDeduplication();
    toastCalls = [];
    hapticCalls = [];
  });

  describe("sanitizeToastMessage", () => {
    it("should preserve harmless text", () => {
      const msg = "Đặt món thành công! Mã đơn: EAT-9912";
      assert.equal(sanitizeToastMessage(msg), msg);
    });

    it("should mask Bearer tokens", () => {
      const msg = "Lỗi xác thực: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.xyz. Vui lòng đăng nhập lại.";
      const sanitized = sanitizeToastMessage(msg);
      assert.equal(sanitized.includes("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9"), false);
      assert.equal(sanitized.includes("Bearer ***"), true);
    });

    it("should mask 16-digit credit card numbers", () => {
      const msg = "Thanh toán qua thẻ 4111 2222 3333 4444 bị từ chối.";
      const sanitized = sanitizeToastMessage(msg);
      assert.equal(sanitized.includes("4111 2222 3333"), false);
      assert.equal(sanitized.includes("**** **** **** 4444"), true);
    });

    it("should mask password fields in strings", () => {
      const msg = 'Dữ liệu gửi lên: {"username":"user@eatzy.vn","password":"secretPassword123"}';
      const sanitized = sanitizeToastMessage(msg);
      assert.equal(sanitized.includes("secretPassword123"), false);
      assert.equal(sanitized.includes('"***"'), true);
    });
  });

  describe("shouldDeduplicate", () => {
    it("should not deduplicate the first message", () => {
      const isDup = shouldDeduplicate("Lỗi mạng", "error", 1000, 2000);
      assert.equal(isDup, false);
    });

    it("should deduplicate identical message within deduplication window", () => {
      notify.error("Lỗi mạng");
      const isDup = shouldDeduplicate("Lỗi mạng", "error", Date.now(), 2000);
      assert.equal(isDup, true);
    });

    it("should allow different message immediately", () => {
      notify.error("Lỗi mạng");
      const isDup = shouldDeduplicate("Lỗi máy chủ", "error", Date.now(), 2000);
      assert.equal(isDup, false);
    });

    it("should allow different type immediately even with same message", () => {
      notify.error("Thông báo hệ thống");
      const isDup = shouldDeduplicate("Thông báo hệ thống", "info", Date.now(), 2000);
      assert.equal(isDup, false);
    });

    it("should allow same message after window expires", () => {
      notify.error("Lỗi mạng");
      const futureTime = Date.now() + 5000;
      const isDup = shouldDeduplicate("Lỗi mạng", "error", futureTime, 2000);
      assert.equal(isDup, false);
    });
  });

  describe("notify API methods & Haptic integration", () => {
    it("notify.success should call toastBackend and trigger haptic.success", () => {
      const id = notify.success("Lưu thành công!");
      assert.equal(id, "toast-success-1");
      assert.equal(toastCalls.length, 1);
      assert.equal(toastCalls[0]!.type, "success");
      assert.equal(toastCalls[0]!.message, "Lưu thành công!");
      assert.deepEqual(hapticCalls, ["success"]);
    });

    it("notify.error should call toastBackend and trigger haptic.error", () => {
      const id = notify.error("Lỗi mạng!");
      assert.equal(id, "toast-error-1");
      assert.equal(toastCalls.length, 1);
      assert.equal(toastCalls[0]!.type, "error");
      assert.deepEqual(hapticCalls, ["error"]);
    });

    it("notify.warning should call toastBackend and trigger haptic.warning", () => {
      const id = notify.warning("Cảnh báo số lượng!");
      assert.equal(id, "toast-warning-1");
      assert.equal(toastCalls.length, 1);
      assert.equal(toastCalls[0]!.type, "warning");
      assert.deepEqual(hapticCalls, ["warning"]);
    });

    it("notify.info should call toastBackend and trigger haptic.light", () => {
      const id = notify.info("Tài xế đang tới");
      assert.equal(id, "toast-info-1");
      assert.equal(toastCalls.length, 1);
      assert.equal(toastCalls[0]!.type, "info");
      assert.deepEqual(hapticCalls, ["light"]);
    });

    it("notify.dismiss should call toastBackend.dismiss", () => {
      notify.dismiss("toast-123");
      assert.equal(toastCalls.length, 1);
      assert.equal(toastCalls[0]!.type, "dismiss");
      assert.equal(toastCalls[0]!.message, "toast-123");
    });

    it("notify should suppress repeated identical calls and return cached ID", () => {
      const id1 = notify.error("Lỗi mạng lặp");
      const id2 = notify.error("Lỗi mạng lặp");
      const id3 = notify.error("Lỗi mạng lặp");

      assert.equal(id1, id2);
      assert.equal(id1, id3);
      assert.equal(toastCalls.length, 1); // Only 1 toast fired!
      assert.equal(hapticCalls.length, 1); // Only 1 haptic fired!
    });
  });
});
