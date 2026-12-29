import type { DriverApplication } from "@repo/api";
import type { FormValues } from "@/shared/form/fields";

/** Full years since a day like `2000-05-20`. */
export function ageOf(day: string, today = new Date()): number {
  const [year = 0, month = 0, date = 0] = day.split("-").map(Number);
  const isBeforeBirthday = today.getMonth() + 1 < month || (today.getMonth() + 1 === month && today.getDate() < date);
  return today.getFullYear() - year - (isBeforeBirthday ? 1 : 0);
}

/** `YYYY-MM-DD`, by the clock of the phone. */
export const dayOf = (at: Date) =>
  [at.getFullYear(), at.getMonth() + 1, at.getDate()].map((part) => String(part).padStart(2, "0")).join("-");

/** The fields of the form, under the names of the server. */
const DOCUMENTS = {
  national_id_front: "idFront",
  national_id_back: "idBack",
  national_id_number: "idNumber",
  profile_photo: "selfie",
  driver_license_image: "licensePhoto",
  driver_license_number: "licenseNumber",
  driver_license_class: "licenseClass",
  driver_license_expiry: "licenseExpiry",
  vehicle_type: "vehicleType",
  vehicle_brand: "brand",
  vehicle_model: "model",
  vehicle_license_plate: "plate",
  vehicle_registration_image: "registration",
  vehicle_insurance_image: "insurance",
  vehicle_photo: "vehiclePhoto",
  criminal_record_image: "recordPhoto",
  criminal_record_number: "recordNumber",
  criminal_record_issue_date: "recordIssued",
  bank_name: "bankName",
  bank_account_holder: "accountHolder",
  bank_account_number: "accountNumber",
  tax_code: "taxCode",
  bank_account_image: "statement",
} as const;

/** What is sent in to apply. An administrator decides about all the rest. */
export function applicationOf(userId: number, values: FormValues): DriverApplication {
  const text = (id: string) => (values[id] ?? "").trim();
  const documents = Object.entries(DOCUMENTS).flatMap(([name, id]) => (text(id) ? [[name, text(id)] as const] : []));
  return {
    ...Object.fromEntries(documents),
    vehicle_year: Number(text("year")),
    user: {
      id: userId,
      name: text("fullName"),
      phoneNumber: text("phone"),
      address: [text("address"), text("city")].filter(Boolean).join(", "),
      gender: text("gender").toUpperCase(),
      age: ageOf(text("dob")),
    },
  };
}
