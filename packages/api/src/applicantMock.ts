import type { DriverProfile, VerificationStatus } from "@repo/types";
import { answer, refuse, sent, type Data } from "./mockTools";

const PAPERS = [
  "national_id",
  "profile_photo",
  "driver_license",
  "vehicle_registration",
  "vehicle_insurance",
  "vehicle_photo",
  "criminal_record",
  "bank_account",
] as const;
/** The one that is refused the first time, to show what happens then. */
const REFUSED = "driver_license";
/** From sending something in to the answer of the administrator. */
const REVIEW_MS = 12_000;

interface ApplicantOptions {
  id: number;
  clock: () => number;
  /** The email of who is signed in, when that is somebody without an application. */
  readEmail: () => string | undefined;
  /** Somebody who drives already: their pictures stand in for those that are only on the phone. */
  papers: DriverProfile;
  onApproved: (driver: DriverProfile) => void;
}

/** A driver who has an account but has sent no documents yet, for the mock mode: any address but the known one. */
export function createApplicantMock({ id, clock, readEmail, papers, onApproved }: ApplicantOptions) {
  const applications = new Map<string, DriverProfile>();
  const answersAt = new Map<string, number>();
  const accountOf = (email: string) => {
    const user = applications.get(email)?.user;
    return {
      id,
      email,
      name: user?.name ?? "New Driver",
      phone: user?.phoneNumber ?? "",
      role: { id, name: "DRIVER" },
    };
  };
  const statuses = (status: VerificationStatus) =>
    Object.fromEntries(PAPERS.map((paper) => [`${paper}_status`, status]));
  const received = (data: Data) =>
    Object.fromEntries(
      Object.entries(sent(data)).map(([name, value]) => [
        name,
        /^(file|content):/.test(String(value)) ? papers[name as keyof DriverProfile] : value,
      ]),
    );

  /** The first answer refuses one paper; the second is the approval. */
  const review = (email: string, application: DriverProfile) => {
    if (clock() < (answersAt.get(email) ?? Infinity)) return;
    answersAt.delete(email);
    Object.assign(application, statuses("APPROVED"));
    if (application.kycEligible === undefined) {
      application.kycEligible = false;
      application[`${REFUSED}_status`] = "REJECTED";
      application[`${REFUSED}_rejection_reason`] = "The photo is blurred. Please take it again in good light.";
      return;
    }
    application.kycEligible = true;
    application.kycRevisionState = { activeRevisionNumber: 1, legacyApproved: false, pendingRevision: null };
    onApproved(application);
  };

  /** `undefined` for the driver of the sample data, and for everything that an applicant has like any other driver. */
  return (route: string, method: string, data: Data): unknown => {
    if (route === "/auth/login") {
      const email = String(data.username ?? "").trim();
      return /^(customer|restaurant|driver|superadmin)@eatzy\.vn$/i.test(email)
        ? undefined
        : answer({ access_token: "sample_session", user: accountOf(email) });
    }
    const email = readEmail();
    if (!email) return undefined;
    if (route === "/auth/account") return answer({ user: accountOf(email) });

    const application = applications.get(email);
    if (application) review(email, application);
    if (application?.kycEligible) return undefined;
    if (route === "/driver-profiles/my-profile") {
      return application ? answer(application) : refuse(404, "No driver profile found for user: New Driver");
    }
    if (route !== "/driver-profiles") return undefined;
    if (method === "POST") {
      if (application) refuse(400, "Driver profile already exists");
      const { user, ...documents } = data;
      const created = { ...received(documents), ...statuses("PENDING"), id: papers.id, status: "OFFLINE" };
      applications.set(email, { ...created, user: { ...user, id, email } } as unknown as DriverProfile);
      answersAt.set(email, clock() + REVIEW_MS);
      return answer(applications.get(email));
    }
    if (!application) return refuse(404, "No driver profile found for user: New Driver");
    Object.assign(application, received(data), {
      [`${REFUSED}_status`]: "PENDING",
      [`${REFUSED}_rejection_reason`]: null,
    });
    answersAt.set(email, clock() + REVIEW_MS);
    return answer(application);
  };
}
