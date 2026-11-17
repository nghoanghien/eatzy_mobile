import type { DriverProfile, VerificationStatus } from "@repo/types";

export interface DriverDocument {
  label: string;
  image: keyof DriverProfile;
  status: keyof DriverProfile;
  /** Without it the reason belongs to another side of the same document. */
  reason?: keyof DriverProfile;
}

const PORTRAIT: DriverDocument = {
  label: "Ảnh chân dung",
  image: "profile_photo",
  status: "profile_photo_status",
  reason: "profile_photo_rejection_reason",
};
const ID_FRONT: DriverDocument = {
  label: "CCCD mặt trước",
  image: "national_id_front",
  status: "national_id_status",
  reason: "national_id_rejection_reason",
};
const ID_BACK: DriverDocument = { label: "CCCD mặt sau", image: "national_id_back", status: "national_id_status" };
const REGISTRATION: DriverDocument = {
  label: "Đăng ký xe",
  image: "vehicle_registration_image",
  status: "vehicle_registration_status",
  reason: "vehicle_registration_rejection_reason",
};
const INSURANCE: DriverDocument = {
  label: "Bảo hiểm xe",
  image: "vehicle_insurance_image",
  status: "vehicle_insurance_status",
  reason: "vehicle_insurance_rejection_reason",
};
const VEHICLE: DriverDocument = {
  label: "Ảnh xe",
  image: "vehicle_photo",
  status: "vehicle_photo_status",
  reason: "vehicle_photo_rejection_reason",
};
const LICENSE: DriverDocument = {
  label: "Giấy phép lái xe",
  image: "driver_license_image",
  status: "driver_license_status",
  reason: "driver_license_rejection_reason",
};
const BANK: DriverDocument = {
  label: "Tài khoản ngân hàng",
  image: "bank_account_image",
  status: "bank_account_status",
  reason: "bank_account_rejection_reason",
};
const RECORD: DriverDocument = {
  label: "Lý lịch tư pháp",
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
  { ...ID_FRONT, label: "Căn cước công dân" },
  LICENSE,
  BANK,
  REGISTRATION,
  INSURANCE,
];

/** Names of the fields in a revision of the documents. */
export const FIELD_NAMES: Record<string, string> = {
  vehicleDetails: "Mô tả xe",
  national_id_front: "CCCD mặt trước",
  national_id_back: "CCCD mặt sau",
  national_id_number: "Số CCCD",
  profile_photo: "Ảnh chân dung",
  driver_license_image: "Ảnh GPLX",
  driver_license_number: "Số GPLX",
  driver_license_class: "Hạng GPLX",
  driver_license_expiry: "Hạn GPLX",
  bank_name: "Ngân hàng",
  bank_branch: "Chi nhánh",
  bank_account_holder: "Chủ tài khoản",
  bank_account_number: "Số tài khoản",
  tax_code: "Mã số thuế",
  bank_account_image: "Ảnh tài khoản",
  vehicle_type: "Loại xe",
  vehicle_brand: "Hãng xe",
  vehicle_model: "Dòng xe",
  vehicle_license_plate: "Biển số",
  vehicle_year: "Năm sản xuất",
  vehicle_registration_image: "Ảnh đăng ký xe",
  vehicle_insurance_image: "Ảnh bảo hiểm xe",
  vehicle_insurance_expiry: "Hạn bảo hiểm xe",
  vehicle_photo: "Ảnh xe",
  criminal_record_image: "Ảnh lý lịch tư pháp",
  criminal_record_number: "Số lý lịch tư pháp",
  criminal_record_issue_date: "Ngày cấp lý lịch tư pháp",
};

export const isImageField = (field: string) => /_(image|photo|front|back)$/.test(field);

export const VEHICLE_TYPES = [
  { value: "Motorcycle", label: "Xe máy" },
  { value: "Electric Bike", label: "Xe điện" },
];

export const vehicleTypeOf = (type?: string) =>
  VEHICLE_TYPES.find(({ value }) => value === type)?.label ?? type ?? "Chưa rõ loại xe";

export const statusOf = (driver: Partial<DriverProfile>, { status }: DriverDocument) =>
  driver[status] as VerificationStatus | undefined;

export const MAX_COD = 10_000_000;
export const COD_STEP = 500_000;
