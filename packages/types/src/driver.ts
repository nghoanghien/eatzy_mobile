import { PaymentMethod } from './common';

export type DriverOrderPhase = 'PICKUP' | 'DELIVERY';

export type DriverEarningsSummary = {
  orderId: string;
  driverId?: string;
  orderSubtotal: number;
  deliveryFee: number;
  driverCommissionRate?: number;
  driverCommissionAmount?: number | null;
  driverNetEarning: number | null;
  restaurantNetEarning?: number;
  platformTotalEarning?: number;
  orderItemsCount?: number;
};

export type DriverOrderOffer = {
  id: string;
  netEarning: number | null; // driver_net_earning
  orderValue: number; // total_amount
  paymentMethod: PaymentMethod;
  distanceKm: number;
  pickup: { name: string; address: string; lng: number; lat: number };
  dropoff: { name?: string; address: string; lng: number; lat: number };
  expireSeconds: number; // 30s countdown
  expiresAt?: string | null;
};

export type DriverActiveOrder = {
  id: string;
  phase: DriverOrderPhase; // PICKUP or DELIVERY
  orderStatus?: string;
  /** Ends in `_PENDING` while the backend is still busy with the last step. */
  workflowStatus?: string;
  /** What the customer pays, with the delivery. */
  totalAmount?: number;
  pickup: { name: string; address: string; lng: number; lat: number };
  dropoff: { name?: string; address: string; lng: number; lat: number };
  driverLocation: { lng: number; lat: number };
  customer?: { id?: number; name?: string; phoneNumber?: string };
  earnings: DriverEarningsSummary;
  paymentMethod: PaymentMethod;
  distanceKm?: number;
};

export type DriverStatus = 'AVAILABLE' | 'BUSY' | 'OFFLINE';
export type VerificationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface UserDriver {
  id: number;
  name: string;
  email: string;
  phoneNumber?: string;
  isActive?: boolean;
  gender?: string;
  age?: number;
  address?: string;
}

/** One set of documents that a driver has sent in, for an admin to approve or reject. */
export interface DriverKycRevision {
  id: number;
  driverProfileId: number;
  revisionNumber: number;
  baseRevisionId: number | null;
  lockVersion: number;
  status: VerificationStatus;
  documents: Record<string, string | number | null>;
  submittedBy: number | null;
  submittedAt: string;
  reviewedBy: number | null;
  reviewedAt: string | null;
  reason: string | null;
  reviewSource: string;
}

export interface DriverKycState {
  activeRevisionNumber: number;
  legacyApproved: boolean;
  pendingRevision: DriverKycRevision | null;
}

export interface SubmitDriverKycRevision {
  baseRevisionNumber: number;
  expectedVersion: number | null;
  documents: Record<string, string | number | null>;
}

export interface DriverProfile {
  kycEligible?: boolean;
  kycRevisionState?: DriverKycState;
  id: number;
  user: UserDriver;
  vehicleDetails?: string;
  status: DriverStatus;
  currentLatitude?: number;
  currentLongitude?: number;
  averageRating?: number;
  codLimit?: number;
  completedTrips?: number;
  /** Off: an offer without an answer goes to another driver, and this one goes offline. */
  autoAccept?: boolean | null;

  // National ID
  national_id_front?: string;
  national_id_back?: string;
  national_id_number?: string;
  national_id_status?: VerificationStatus;
  national_id_rejection_reason?: string;

  // Profile Photo
  profile_photo?: string;
  profile_photo_status?: VerificationStatus;
  profile_photo_rejection_reason?: string;

  // Driver License
  driver_license_image?: string;
  driver_license_number?: string;
  driver_license_class?: string;
  driver_license_expiry?: string;
  driver_license_status?: VerificationStatus;
  driver_license_rejection_reason?: string;

  // Bank Info
  bank_name?: string;
  bank_branch?: string;
  bank_account_holder?: string;
  bank_account_number?: string;
  tax_code?: string;
  bank_account_image?: string;
  bank_account_status?: VerificationStatus;
  bank_account_rejection_reason?: string;

  // Vehicle Info
  vehicle_type?: string;
  vehicle_brand?: string;
  vehicle_model?: string;
  vehicle_license_plate?: string;
  vehicle_year?: number;
  vehicle_registration_image?: string;
  vehicle_registration_status?: VerificationStatus;
  vehicle_registration_rejection_reason?: string;
  vehicle_insurance_image?: string;
  vehicle_insurance_expiry?: string;
  vehicle_insurance_status?: VerificationStatus;
  vehicle_insurance_rejection_reason?: string;
  vehicle_photo?: string;
  vehicle_photo_status?: VerificationStatus;
  vehicle_photo_rejection_reason?: string;

  // Criminal Record
  criminal_record_image?: string;
  criminal_record_number?: string;
  criminal_record_issue_date?: string;
  criminal_record_status?: VerificationStatus;
  criminal_record_rejection_reason?: string;
}

export interface CreateDriverProfileDto extends Partial<Omit<DriverProfile, "id" | "user">> {
  user: { id: number };
}

export interface UpdateDriverProfileDto extends Partial<DriverProfile> {
  id: number;
}

/**
 * Driver order history item - extends Order with driver-specific fields
 * Used in driver app history feature
 */
export interface DriverHistoryOrder {
  id: string;
  code?: string;
  status: string;
  restaurantId: string;
  deliveryLocation: {
    lat: number;
    lng: number;
    address?: string;
  };
  restaurantLocation: {
    lat: number;
    lng: number;
    name?: string;
    address?: string;
  };
  driverLocation: {
    lat: number;
    lng: number;
    name?: string;
  };
  items: {
    id: string;
    name: string;
    price: number;
    quantity: number;
    restaurantId: string;
    imageUrl?: string;
    orderItemOptions?: {
      id: number;
      menuOption: {
        id: number;
        name: string;
        priceAdjustment: number;
      };
    }[];
  }[];
  subtotal: number;
  fee: number;
  discount: number;
  total: number;
  createdAt?: string;
  earnings: number; // Driver's net income
  platformFee: number;
  distance: number; // in km
  duration: number; // in minutes
  customerName: string;
  voucherCode?: string;
}

export interface Driver {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  idNumber?: string;
  dateOfBirth?: string;
  address?: string;
  registrationDate?: string;
  status: 'active' | 'disabled' | string;
  vehicleType?: string;
  licensePlate?: string;
  rating?: number;
  totalTrips?: number;
  totalEarnings?: number;
  profilePhoto?: string;
}


