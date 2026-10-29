import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  shouldAutoScrollOnNewMessage,
  canSendMessage,
  DRIVER_QUICK_MESSAGES,
  CUSTOMER_QUICK_MESSAGES,
} from "../../chat/chatScrollLogic";
import { chatDraftManager } from "../../chat/ChatDraftManager";

describe("Chat Scroll Behavior - shouldAutoScrollOnNewMessage", () => {
  it("should ALWAYS auto-scroll when user sends their own message, even if scrolled up", () => {
    // Scrolled far up (e.g. 500px away from bottom)
    const result = shouldAutoScrollOnNewMessage({
      scrollOffset: 500,
      threshold: 80,
      isOwnMessage: true,
    });
    assert.equal(result, true);
  });

  it("should auto-scroll on incoming partner message when user is near bottom (offset <= 80)", () => {
    // Exactly at bottom
    assert.equal(
      shouldAutoScrollOnNewMessage({
        scrollOffset: 0,
        threshold: 80,
        isOwnMessage: false,
      }),
      true
    );

    // Near bottom (e.g. offset = 45px <= 80px)
    assert.equal(
      shouldAutoScrollOnNewMessage({
        scrollOffset: 45,
        threshold: 80,
        isOwnMessage: false,
      }),
      true
    );

    // Exactly at threshold
    assert.equal(
      shouldAutoScrollOnNewMessage({
        scrollOffset: 80,
        threshold: 80,
        isOwnMessage: false,
      }),
      true
    );
  });

  it("should NOT auto-scroll on incoming partner message when user is scrolled up reading old history (offset > 80)", () => {
    // Offset > threshold
    assert.equal(
      shouldAutoScrollOnNewMessage({
        scrollOffset: 120,
        threshold: 80,
        isOwnMessage: false,
      }),
      false
    );

    assert.equal(
      shouldAutoScrollOnNewMessage({
        scrollOffset: 650,
        threshold: 80,
        isOwnMessage: false,
      }),
      false
    );
  });

  it("should respect custom threshold value", () => {
    // Custom threshold = 150
    assert.equal(
      shouldAutoScrollOnNewMessage({
        scrollOffset: 120,
        threshold: 150,
        isOwnMessage: false,
      }),
      true
    );

    assert.equal(
      shouldAutoScrollOnNewMessage({
        scrollOffset: 180,
        threshold: 150,
        isOwnMessage: false,
      }),
      false
    );
  });
});

describe("Composer Validation - canSendMessage", () => {
  it("should reject empty string", () => {
    assert.equal(canSendMessage(""), false);
  });

  it("should reject whitespace only string", () => {
    assert.equal(canSendMessage("   "), false);
    assert.equal(canSendMessage("\t\n  \r\n"), false);
  });

  it("should accept valid single-line message", () => {
    assert.equal(canSendMessage("Xin chào bạn!"), true);
  });

  it("should accept valid multi-line message", () => {
    assert.equal(canSendMessage("Dạ quán ơi,\nCho em thêm 1 ly trà đá nhé!"), true);
  });

  it("should accept quick messages for Driver and Customer", () => {
    for (const msg of DRIVER_QUICK_MESSAGES) {
      assert.equal(canSendMessage(msg), true);
    }
    for (const msg of CUSTOMER_QUICK_MESSAGES) {
      assert.equal(canSendMessage(msg), true);
    }
  });
});

describe("Session Draft Manager - ChatDraftManager", () => {
  beforeEach(() => {
    chatDraftManager.clearAll();
  });

  it("should return empty string when no draft exists for an order", () => {
    assert.equal(chatDraftManager.getDraft(9999), "");
    assert.equal(chatDraftManager.hasDraft(9999), false);
  });

  it("should save and retrieve draft across navigation transitions", () => {
    chatDraftManager.setDraft(1003, "Em đang đợi quán nướng sườn");
    assert.equal(chatDraftManager.getDraft(1003), "Em đang đợi quán nướng sườn");
    assert.equal(chatDraftManager.hasDraft(1003), true);
  });

  it("should clear draft when requested or when set to empty", () => {
    chatDraftManager.setDraft(1003, "Đang soạn tin...");
    assert.equal(chatDraftManager.hasDraft(1003), true);

    chatDraftManager.clearDraft(1003);
    assert.equal(chatDraftManager.getDraft(1003), "");
    assert.equal(chatDraftManager.hasDraft(1003), false);

    chatDraftManager.setDraft(1003, "");
    assert.equal(chatDraftManager.hasDraft(1003), false);
  });

  it("should isolate drafts between different order IDs", () => {
    chatDraftManager.setDraft(1001, "Draft for order 1001");
    chatDraftManager.setDraft(1002, "Draft for order 1002");

    assert.equal(chatDraftManager.getDraft(1001), "Draft for order 1001");
    assert.equal(chatDraftManager.getDraft(1002), "Draft for order 1002");

    chatDraftManager.clearDraft(1001);
    assert.equal(chatDraftManager.getDraft(1001), "");
    assert.equal(chatDraftManager.getDraft(1002), "Draft for order 1002");
  });
});

describe("Focus Chain Logic", () => {
  function simulateFocusChain<T extends string>(keys: readonly T[]) {
    const focusedHistory: (string | null)[] = [];
    let currentFocused: string | null = null;

    const mockInputs = new Map<string, { focus: () => void }>();

    for (const key of keys) {
      mockInputs.set(key, {
        focus: () => {
          currentFocused = key;
          focusedHistory.push(key);
        },
      });
    }

    const getProps = (key: T) => {
      const idx = keys.indexOf(key);
      const isLast = idx === keys.length - 1;
      const nextKey = isLast ? null : keys[idx + 1];

      return {
        returnKeyType: isLast ? ("done" as const) : ("next" as const),
        blurOnSubmit: isLast,
        submit: () => {
          if (nextKey) {
            mockInputs.get(nextKey)?.focus();
          }
        },
      };
    };

    return { getProps, focusedHistory, getCurrentFocused: () => currentFocused };
  }

  it("should assign returnKeyType 'next' and blurOnSubmit=false on intermediate inputs", () => {
    const chain = simulateFocusChain(["email", "password", "confirmPassword"] as const);

    const emailProps = chain.getProps("email");
    assert.equal(emailProps.returnKeyType, "next");
    assert.equal(emailProps.blurOnSubmit, false);

    const passwordProps = chain.getProps("password");
    assert.equal(passwordProps.returnKeyType, "next");
    assert.equal(passwordProps.blurOnSubmit, false);
  });

  it("should assign returnKeyType 'done' and blurOnSubmit=true on the final input", () => {
    const chain = simulateFocusChain(["email", "password"] as const);

    const passProps = chain.getProps("password");
    assert.equal(passProps.returnKeyType, "done");
    assert.equal(passProps.blurOnSubmit, true);
  });

  it("should advance focus sequentially when submitEditing is called", () => {
    const chain = simulateFocusChain(["firstName", "lastName", "phone"] as const);

    // Initial focus on firstName
    chain.getProps("firstName").submit();
    assert.equal(chain.getCurrentFocused(), "lastName");

    // Submit on lastName advances to phone
    chain.getProps("lastName").submit();
    assert.equal(chain.getCurrentFocused(), "phone");

    // Submit on phone (last) does not advance
    chain.getProps("phone").submit();
    assert.equal(chain.getCurrentFocused(), "phone");
  });
});
