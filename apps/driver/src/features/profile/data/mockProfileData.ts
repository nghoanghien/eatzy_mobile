import type { DriverProfile } from "@repo/types";

export const DRIVER_KYC_FIELDS = [
  "vehicleDetails",
  "national_id_front",
  "national_id_back",
  "national_id_number",
  "profile_photo",
  "driver_license_image",
  "driver_license_number",
  "driver_license_class",
  "driver_license_expiry",
  "bank_name",
  "bank_branch",
  "bank_account_holder",
  "bank_account_number",
  "tax_code",
  "bank_account_image",
  "vehicle_type",
  "vehicle_brand",
  "vehicle_model",
  "vehicle_license_plate",
  "vehicle_year",
  "vehicle_registration_image",
  "vehicle_insurance_image",
  "vehicle_insurance_expiry",
  "vehicle_photo",
  "criminal_record_image",
  "criminal_record_number",
  "criminal_record_issue_date",
] as const satisfies readonly (keyof DriverProfile)[];

export type DriverKycField = (typeof DRIVER_KYC_FIELDS)[number];
export type DriverKycDocuments = Partial<Record<DriverKycField, string | number | null>>;

export interface DriverKycPendingRevision {
  revisionNumber: number;
  lockVersion?: number | null;
  documents: DriverKycDocuments;
}

export interface DriverKycRevisionState {
  activeRevisionNumber: number;
  legacyApproved: boolean;
  pendingRevision: DriverKycPendingRevision | null;
}

export interface DriverKycRevision {
  id: number;
  revisionNumber: number;
  status: string;
  reviewSource?: "LEGACY_BASELINE" | "MANUAL" | string;
  submittedAt: string;
  reason?: string | null;
}

/**
 * Local extended DriverProfile including KYC revision metadata used by the web Profile screen.
 */
export interface DriverProfileWithKyc extends DriverProfile {
  kycEligible?: boolean;
  kycRevisionState?: DriverKycRevisionState;
}

export const INITIAL_MOCK_DRIVER_PROFILE: DriverProfileWithKyc = {
  id: 3,
  user: {
    id: 3,
    name: "Nguyễn Văn Tài",
    email: "driver@eatzy.vn",
    phoneNumber: "0901234567",
    gender: "MALE",
    age: 28,
    address: "123 Lê Lợi, Quận 1, TP. Hồ Chí Minh",
    isActive: true,
  },
  status: "AVAILABLE",
  averageRating: 4.9,
  completedTrips: 128,
  codLimit: 2000000,
  profile_photo: "https://i.pravatar.cc/150?img=11",
  national_id_number: "079098001234",
  driver_license_number: "790123456789",
  driver_license_class: "A1",
  driver_license_expiry: "2030-12-31",
  vehicle_type: "Xe máy",
  vehicle_brand: "Honda",
  vehicle_model: "Air Blade 125",
  vehicle_license_plate: "59X3-123.45",
  vehicle_year: 2023,
  vehicle_photo_status: "APPROVED",
  vehicle_registration_status: "APPROVED",
  vehicle_insurance_status: "APPROVED",
  vehicle_insurance_expiry: "2027-06-30",
  bank_name: "Techcombank",
  bank_branch: "Chi nhánh Quận 1",
  bank_account_holder: "NGUYEN VAN TAI",
  bank_account_number: "19034567890123",
  tax_code: "8012345678",
  bank_account_status: "APPROVED",
  kycEligible: true,
  kycRevisionState: {
    activeRevisionNumber: 1,
    legacyApproved: false,
    pendingRevision: null,
  },
};

export const INITIAL_MOCK_KYC_HISTORY: DriverKycRevision[] = [
  {
    id: 101,
    revisionNumber: 1,
    status: "APPROVED",
    reviewSource: "MANUAL",
    submittedAt: "2026-10-12T08:30:00.000Z",
    reason: null,
  },
];
