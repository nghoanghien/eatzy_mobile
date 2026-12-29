export type PasswordLanguage = "en" | "vi";

/** The calls behind "forgot password". `authApi` has exactly these. */
export interface PasswordResetApi {
  forgotPassword: (email: string) => Promise<{ data?: { resendAfterSeconds?: number } | null } | void>;
  checkPasswordCode: (email: string, code: string) => Promise<unknown>;
  resetPassword: (email: string, code: string, newPassword: string) => Promise<unknown>;
}

const VIETNAMESE: Record<string, string> = {
  "That code is not right": "Mã không đúng",
  "This code is no longer valid. Ask for a new one": "Mã đã hết hiệu lực, hãy gửi lại mã mới",
  "Your current password is not right": "Mật khẩu hiện tại không đúng",
  "Choose a password that is different from the current one": "Hãy chọn mật khẩu khác mật khẩu hiện tại",
  "A password needs at least 8 characters": "Mật khẩu phải có ít nhất 8 ký tự",
};

/** What the server says about a password or a code, in the language of the app. */
export function passwordMessage(error: unknown, language: PasswordLanguage): string {
  const value = (error as { message?: unknown } | null)?.message;
  const text = typeof value === "string" ? value.trim().slice(0, 300) : "";
  if (language === "vi") return VIETNAMESE[text] ?? "Không thể xử lý yêu cầu, vui lòng thử lại";
  return text || "Something went wrong. Please try again.";
}

const bytesOf = (text: string) => encodeURIComponent(text).replace(/%[0-9A-F]{2}/g, "x").length;

/** What is wrong with a new password; the server checks the same. */
export function newPasswordIssues(
  { password, again }: { password: string; again: string },
  language: PasswordLanguage,
) {
  const isVietnamese = language === "vi";
  const issues: { path: string[]; message: string }[] = [];
  if (password.length < 8)
    issues.push({
      path: ["password"],
      message: isVietnamese ? "Mật khẩu phải có ít nhất 8 ký tự" : "Use at least 8 characters",
    });
  else if (bytesOf(password) > 72)
    issues.push({ path: ["password"], message: isVietnamese ? "Mật khẩu quá dài" : "This password is too long" });
  if (password !== again)
    issues.push({
      path: ["again"],
      message: isVietnamese ? "Mật khẩu xác nhận không khớp" : "The passwords are not the same",
    });
  return issues;
}
