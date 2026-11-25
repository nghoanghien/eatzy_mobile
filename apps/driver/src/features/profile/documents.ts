import { driverKycFields } from "@repo/api";
import type { DriverProfile, SubmitDriverKycRevision } from "@repo/types";
import { atLeast, type FormField, type FormValues } from "@/shared/form/fields";
import { VN_BANKS } from "@/shared/form/vn";

const PAPER = 1.6;
type Text = Extract<FormField, { kind: "text" }>;
const text = (id: string, label: string, rest: Partial<Text> = {}): FormField => ({
  kind: "text",
  id,
  label,
  isOptional: true,
  maxLength: 255,
  ...rest,
});
const photo = (id: string, label: string, ratio = PAPER): FormField => ({
  kind: "photo",
  id,
  label,
  ratio,
  isOptional: true,
});
const date = (id: string, label: string, yearsAhead?: number): FormField => ({
  kind: "date",
  id,
  label,
  yearsAhead,
  isOptional: true,
});
const code = { autoCapitalize: "characters" } as const;

/** Everything that goes through a review, in the groups of the application form. */
export const DOCUMENTS: readonly { title: string; fields: readonly FormField[] }[] = [
  {
    title: "Identity",
    fields: [
      text("national_id_number", "ID number", { ...code, check: atLeast(6, "This number is too short") }),
      photo("national_id_front", "Front of the ID"),
      photo("national_id_back", "Back of the ID"),
      photo("profile_photo", "Portrait", 1),
    ],
  },
  {
    title: "Driving license",
    fields: [
      text("driver_license_number", "License number", { ...code, check: atLeast(6, "This number is too short") }),
      text("driver_license_class", "Class", code),
      date("driver_license_expiry", "Valid until", 20),
      photo("driver_license_image", "Photo of the license"),
    ],
  },
  {
    title: "Vehicle",
    fields: [
      text("vehicle_type", "Type"),
      text("vehicle_brand", "Brand", { autoCapitalize: "words" }),
      text("vehicle_model", "Model", { autoCapitalize: "words" }),
      text("vehicle_license_plate", "License plate", { ...code, check: atLeast(6, "Enter the full license plate") }),
      text("vehicle_year", "Year of manufacture", {
        keyboardType: "number-pad",
        maxLength: 4,
        check: (value) => (/^(19|20)\d\d$/.test(value) ? undefined : "Enter a year, such as 2022"),
      }),
      text("vehicleDetails", "Other details"),
      photo("vehicle_photo", "The whole vehicle, with its plate", 4 / 3),
      photo("vehicle_registration_image", "Vehicle registration"),
      photo("vehicle_insurance_image", "Insurance"),
      date("vehicle_insurance_expiry", "Insurance valid until", 10),
    ],
  },
  {
    title: "Criminal record",
    fields: [
      text("criminal_record_number", "Certificate number", code),
      date("criminal_record_issue_date", "Issue date"),
      photo("criminal_record_image", "Photo of the certificate", 3 / 4),
    ],
  },
  {
    title: "Bank and tax",
    fields: [
      {
        kind: "select",
        id: "bank_name",
        label: "Bank",
        placeholder: "Choose your bank",
        options: VN_BANKS,
        isOptional: true,
      },
      text("bank_branch", "Branch"),
      text("bank_account_holder", "Account holder", code),
      text("bank_account_number", "Account number", {
        keyboardType: "number-pad",
        maxLength: 20,
        check: (value) => (/^\d{6,20}$/.test(value) ? undefined : "An account number has 6 to 20 digits"),
      }),
      text("tax_code", "Tax code", code),
      photo("bank_account_image", "Bank statement or card"),
    ],
  },
];
export const DOCUMENT_FIELDS = DOCUMENTS.flatMap(({ fields }) => fields);

/** What the changes are made to: the draft that waits for a review, or else what was approved. */
function baseOf(profile: DriverProfile): Record<string, string | number | null | undefined> {
  const pending = profile.kycRevisionState?.pendingRevision;
  return pending ? pending.documents : Object.fromEntries(driverKycFields.map((id) => [id, profile[id]]));
}

export function draftOf(profile: DriverProfile): FormValues {
  const base = baseOf(profile);
  return Object.fromEntries(
    DOCUMENT_FIELDS.map(({ id, kind }) => {
      const value = String(base[id] ?? "");
      return [id, kind === "date" ? value.slice(0, 10) : value];
    }),
  );
}

/** Only what is different; an empty field takes the value away. */
export function changesOf(profile: DriverProfile, draft: FormValues): SubmitDriverKycRevision["documents"] {
  const before = draftOf(profile);
  const changed = driverKycFields.filter((id) => (draft[id] ?? "").trim() !== before[id]);
  return Object.fromEntries(
    changed.map((id) => {
      const value = (draft[id] ?? "").trim();
      return [id, value === "" ? null : id === "vehicle_year" ? Number(value) : value];
    }),
  );
}
