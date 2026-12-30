import { BadgeCheck, Bike, FileText, FileWarning, IdCard, User, Wallet, type LucideIcon } from "@repo/ui";
import { atLeast, type FormField, type FormValues } from "@/shared/form/fields";
import { VN_BANKS, VN_PROVINCES } from "@/shared/form/vn";
import { ageOf, dayOf } from "./application";

export interface RegisterStep {
  id: string;
  /** Under its number at the top. */
  name: string;
  title: string;
  subtitle: string;
  icon: LucideIcon;
  fields: readonly FormField[];
}

const DOCUMENT = 1.6;
const options = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }));
const YEARS = Array.from({ length: new Date().getFullYear() - 1989 }, (_, i) => String(1990 + i)).reverse();

/** What a driver sends in to apply, in the order of the web app. The last step only asks to agree. */
export const STEPS: readonly RegisterStep[] = [
  {
    id: "personal",
    name: "Personal",
    title: "Personal Profile",
    subtitle: "Who you are",
    icon: User,
    fields: [
      {
        kind: "text",
        id: "fullName",
        label: "Full legal name",
        placeholder: "As shown on your ID",
        autoCapitalize: "words",
        check: atLeast(2, "Enter your full name"),
      },
      {
        kind: "text",
        id: "phone",
        label: "Phone number",
        placeholder: "0901234567",
        keyboardType: "phone-pad",
        maxLength: 12,
        check: (value) => (/^(0|\+84)\d{9}$/.test(value) ? undefined : "Enter a phone number, such as 0901234567"),
      },
      {
        kind: "date",
        id: "dob",
        label: "Date of birth",
        startYear: new Date().getFullYear() - 25,
        check: (value) => (ageOf(value) >= 18 ? undefined : "A driver is at least 18 years old"),
      },
      {
        kind: "choice",
        id: "gender",
        label: "Gender",
        options: options({ male: "Male", female: "Female", other: "Other" }),
      },
      {
        kind: "text",
        id: "address",
        label: "Home address",
        placeholder: "Street, district",
        check: atLeast(5, "Enter your full address"),
      },
      {
        kind: "select",
        id: "city",
        label: "Province / city",
        placeholder: "Where you will drive",
        options: VN_PROVINCES,
      },
    ],
  },
  {
    id: "kyc",
    name: "Identity",
    title: "Identity Vault",
    subtitle: "Government documents",
    icon: IdCard,
    fields: [
      {
        kind: "choice",
        id: "idType",
        label: "Document",
        options: options({ CCCD: "CCCD", CMND: "CMND", PASSPORT: "Passport" }),
      },
      {
        kind: "text",
        id: "idNumber",
        label: "Document number",
        placeholder: "012345678901",
        autoCapitalize: "characters",
        check: atLeast(6, "This number is too short"),
      },
      { kind: "photo", id: "idFront", label: "Front of the document", ratio: DOCUMENT },
      { kind: "photo", id: "idBack", label: "Back of the document", ratio: DOCUMENT },
      {
        kind: "photo",
        id: "selfie",
        label: "Selfie",
        ratio: 1,
        hint: "Your face must be clearly visible, in even light.",
      },
    ],
  },
  {
    id: "license",
    name: "License",
    title: "Driver Permit",
    subtitle: "Your driving license",
    icon: BadgeCheck,
    fields: [
      {
        kind: "text",
        id: "licenseNumber",
        label: "License number",
        placeholder: "790123456789",
        autoCapitalize: "characters",
        check: atLeast(6, "This number is too short"),
      },
      { kind: "choice", id: "licenseClass", label: "Class", options: options({ A1: "A1", A2: "A2" }) },
      {
        kind: "date",
        id: "licenseExpiry",
        label: "Valid until",
        yearsAhead: 20,
        isOptional: true,
        hint: "Leave it empty when the license has no end date.",
      },
      {
        kind: "photo",
        id: "licensePhoto",
        label: "Photo of the license",
        ratio: DOCUMENT,
        hint: "All text must be readable, without glare from the flash.",
      },
    ],
  },
  {
    id: "vehicle",
    name: "Vehicle",
    title: "Fleet Asset",
    subtitle: "What you will drive",
    icon: Bike,
    fields: [
      {
        kind: "choice",
        id: "vehicleType",
        label: "Type",
        options: options({ MANUAL: "Manual", SCOOTER: "Scooter", ELECTRIC: "Electric" }),
      },
      { kind: "text", id: "brand", label: "Brand", placeholder: "Honda, Yamaha…", autoCapitalize: "words" },
      { kind: "text", id: "model", label: "Model", placeholder: "Air Blade, Exciter…", autoCapitalize: "words" },
      {
        kind: "text",
        id: "plate",
        label: "License plate",
        placeholder: "59-X1 123.45",
        autoCapitalize: "characters",
        check: atLeast(6, "Enter the full license plate"),
      },
      { kind: "select", id: "year", label: "Year of manufacture", placeholder: "Choose a year", options: YEARS },
      { kind: "photo", id: "registration", label: "Vehicle registration", ratio: DOCUMENT },
      { kind: "photo", id: "insurance", label: "Insurance", ratio: DOCUMENT },
      { kind: "photo", id: "vehiclePhoto", label: "The whole vehicle, with its plate", ratio: 4 / 3 },
    ],
  },
  {
    id: "criminal",
    name: "Record",
    title: "Criminal Record",
    subtitle: "Your certificate of conduct",
    icon: FileWarning,
    fields: [
      {
        kind: "text",
        id: "recordNumber",
        label: "Certificate number",
        placeholder: "123/STP-LLTP",
        autoCapitalize: "characters",
        check: atLeast(6, "This number is too short"),
      },
      {
        kind: "date",
        id: "recordIssued",
        label: "Issue date",
        check: (value) => (value <= dayOf(new Date()) ? undefined : "This day has not come yet"),
      },
      { kind: "photo", id: "recordPhoto", label: "Photo of the certificate", ratio: 3 / 4 },
    ],
  },
  {
    id: "bank",
    name: "Payout",
    title: "Payout Protocol",
    subtitle: "Bank and tax",
    icon: Wallet,
    fields: [
      { kind: "select", id: "bankName", label: "Bank", placeholder: "Choose your bank", options: VN_BANKS },
      {
        kind: "text",
        id: "accountHolder",
        label: "Account holder",
        placeholder: "NGUYEN VAN A",
        autoCapitalize: "characters",
        check: atLeast(2, "Enter the name on the account"),
      },
      {
        kind: "text",
        id: "accountNumber",
        label: "Account number",
        placeholder: "0123456789",
        keyboardType: "number-pad",
        maxLength: 20,
        check: (value) => (/^\d{6,20}$/.test(value) ? undefined : "An account number has 6 to 20 digits"),
      },
      {
        kind: "text",
        id: "taxCode",
        label: "Tax code",
        placeholder: "Your personal tax code",
        autoCapitalize: "characters",
        check: atLeast(8, "A tax code has at least 8 characters"),
      },
      {
        kind: "photo",
        id: "statement",
        label: "Bank statement or card",
        ratio: DOCUMENT,
        isOptional: true,
        hint: "Optional. It helps us to check the account.",
      },
    ],
  },
  { id: "terms", name: "Submit", title: "Final Protocol", subtitle: "Check and send", icon: FileText, fields: [] },
];

export const START: FormValues = { gender: "male", idType: "CCCD", licenseClass: "A1", vehicleType: "SCOOTER" };
