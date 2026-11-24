import type { DriverProfile, VerificationStatus } from "@repo/types";

export interface DriverDocument {
  label: string;
  image: keyof DriverProfile;
  status: keyof DriverProfile;
  /** Without it the reason belongs to another side of the same document. */
  reason?: keyof DriverProfile;
}

const PORTRAIT: DriverDocument = {
  label: "Portrait photo",
  image: "profile_photo",
  status: "profile_photo_status",
  reason: "profile_photo_rejection_reason",
};
const ID_FRONT: DriverDocument = {
  label: "ID card front",
  image: "national_id_front",
  status: "national_id_status",
  reason: "national_id_rejection_reason",
};
const ID_BACK: DriverDocument = { label: "ID card back", image: "national_id_back", status: "national_id_status" };
const REGISTRATION: DriverDocument = {
  label: "Vehicle registration",
  image: "vehicle_registration_image",
  status: "vehicle_registration_status",
  reason: "vehicle_registration_rejection_reason",
};
const INSURANCE: DriverDocument = {
  label: "Vehicle insurance",
  image: "vehicle_insurance_image",
  status: "vehicle_insurance_status",
  reason: "vehicle_insurance_rejection_reason",
};
const VEHICLE: DriverDocument = {
  label: "Vehicle photo",
  image: "vehicle_photo",
  status: "vehicle_photo_status",
  reason: "vehicle_photo_rejection_reason",
};
const LICENSE: DriverDocument = {
  label: "Driver's license",
  image: "driver_license_image",
  status: "driver_license_status",
  reason: "driver_license_rejection_reason",
};
const BANK: DriverDocument = {
  label: "Bank account",
  image: "bank_account_image",
  status: "bank_account_status",
  reason: "bank_account_rejection_reason",
};
const RECORD: DriverDocument = {
  label: "Criminal record",
  image: "criminal_record_image",
  status: "criminal_record_status",
  reason: "criminal_record_rejection_reason",
};

export const DOCUMENTS = {
  identity: [PORTRAIT, ID_FRONT, ID_BACK],
  vehicle: [REGISTRATION, INSURANCE, VEHICLE, LICENSE],
  finance: [BANK],
  system: [RECORD],
};

/** The six that decide whether a driver may work. */
export const COMPLIANCE: DriverDocument[] = [
  PORTRAIT,
  { ...ID_FRONT, label: "ID card" },
  LICENSE,
  BANK,
  REGISTRATION,
  INSURANCE,
];

/** Names of the fields in a revision of the documents. */
export const FIELD_NAMES: Record<string, string> = {
  vehicleDetails: "Vehicle description",
  national_id_front: "ID card front",
  national_id_back: "ID card back",
  national_id_number: "ID card number",
  profile_photo: "Portrait photo",
  driver_license_image: "License photo",
  driver_license_number: "License number",
  driver_license_class: "License class",
  driver_license_expiry: "License expiry",
  bank_name: "Bank",
  bank_branch: "Branch",
  bank_account_holder: "Account holder",
  bank_account_number: "Account number",
  tax_code: "Tax code",
  bank_account_image: "Account photo",
  vehicle_type: "Vehicle type",
  vehicle_brand: "Brand",
  vehicle_model: "Model",
  vehicle_license_plate: "License plate",
  vehicle_year: "Year of manufacture",
  vehicle_registration_image: "Registration photo",
  vehicle_insurance_image: "Insurance photo",
  vehicle_insurance_expiry: "Insurance expiry",
  vehicle_photo: "Vehicle photo",
  criminal_record_image: "Criminal record photo",
  criminal_record_number: "Criminal record number",
  criminal_record_issue_date: "Criminal record issue date",
};

export const isImageField = (field: string) => /_(image|photo|front|back)$/.test(field);

export const VEHICLE_TYPES = [
  { value: "Motorcycle", label: "Motorcycle" },
  { value: "Electric Bike", label: "Electric bike" },
];

export const vehicleTypeOf = (type?: string) =>
  VEHICLE_TYPES.find(({ value }) => value === type)?.label ?? type ?? "Unknown vehicle";

export const statusOf = (driver: Partial<DriverProfile>, { status }: DriverDocument) =>
  driver[status] as VerificationStatus | undefined;

export const MAX_COD = 10_000_000;
export const COD_STEP = 500_000;
