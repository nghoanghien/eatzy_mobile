/** The calls behind "forgot password". `authApi` has exactly these. */
export interface PasswordResetApi {
  forgotPassword: (email: string) => Promise<{ data?: { resendAfterSeconds?: number } | null } | void>;
  checkPasswordCode: (email: string, code: string) => Promise<unknown>;
  resetPassword: (email: string, code: string, newPassword: string) => Promise<unknown>;
}

/** What the server says about a password or a code. */
export function passwordMessage(error: unknown): string {
  const value = (error as { message?: unknown } | null)?.message;
  const text = typeof value === "string" ? value.trim().slice(0, 300) : "";
  return text || "Something went wrong. Please try again.";
}

const bytesOf = (text: string) => encodeURIComponent(text).replace(/%[0-9A-F]{2}/g, "x").length;

/** What is wrong with a new password; the server checks the same. */
export function newPasswordIssues({ password, again }: { password: string; again: string }) {
  const issues: { path: string[]; message: string }[] = [];
  if (password.length < 8)
    issues.push({
      path: ["password"],
      message: "Use at least 8 characters",
    });
  else if (bytesOf(password) > 72) issues.push({ path: ["password"], message: "This password is too long" });
  if (password !== again)
    issues.push({
      path: ["again"],
      message: "The passwords are not the same",
    });
  return issues;
}
