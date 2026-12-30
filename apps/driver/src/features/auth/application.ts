import { driverApi } from "@repo/api";
import type { DriverProfile } from "@repo/types";
import { clearDraft, loadDraft } from "@/features/register/draftStore";

/** The application of who is signed in, or `null` when nothing has been sent in yet. */
export async function myApplication(): Promise<DriverProfile | null> {
  try {
    return (await driverApi.getMyProfile()).data ?? null;
  } catch (error) {
    const message = (error as { message?: unknown } | null)?.message;
    if (typeof message === "string" && message.startsWith("No driver profile found")) return null;
    throw error;
  }
}

/** Whether an administrator has ever approved this driver. */
export const isApproved = ({ kycEligible, kycRevisionState: state }: DriverProfile) =>
  kycEligible === true || (!!state && (state.legacyApproved || state.activeRevisionNumber > 0));

/** How long the first page may wait for the server. */
const PATIENCE_MS = 6_000;

/**
 * Where a driver belongs after signing in. Without an answer that is what they were filling in, or the home page, which
 * asks again by itself.
 */
export async function firstPage(): Promise<"/home" | "/application" | "/pending-review"> {
  try {
    const application = await Promise.race([
      myApplication(),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("The server is slow")), PATIENCE_MS)),
    ]);
    if (!application) return "/application";
    // Sent already, perhaps from another phone
    clearDraft();
    return isApproved(application) ? "/home" : "/pending-review";
  } catch {
    return loadDraft() ? "/application" : "/home";
  }
}
