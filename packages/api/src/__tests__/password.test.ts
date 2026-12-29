import assert from "node:assert/strict";
import { test } from "node:test";
import { newPasswordIssues, passwordMessage } from "../password";

const wrong = (password: string, again = password) =>
  newPasswordIssues({ password, again }, "en").map(({ path, message }) => `${path[0]}: ${message}`);

test("a new password is checked the way the server does it", () => {
  assert.deepEqual(wrong("long-enough"), []);
  assert.deepEqual(wrong("short"), ["password: Use at least 8 characters"]);
  // The server counts bytes: a letter with an accent has up to three
  assert.deepEqual(wrong("ế".repeat(25)), ["password: This password is too long"]);
  assert.deepEqual(wrong("ế".repeat(24)), []);
  assert.deepEqual(wrong("long-enough", "different"), ["again: The passwords are not the same"]);
});

test("what the server says is told in the language of the app", () => {
  const error = { statusCode: 400, message: "That code is not right" };
  assert.equal(passwordMessage(error, "en"), "That code is not right");
  assert.equal(passwordMessage(error, "vi"), "Mã không đúng");
  assert.match(passwordMessage({ message: "Something new" }, "vi"), /thử lại/);
  assert.match(passwordMessage(undefined, "en"), /try again/);
});
