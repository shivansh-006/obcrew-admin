/**
 * Financial Settlements & Ledgers Types
 * Aligned with obpark-backend/src/modules/crew/wallet & obpark-backend/src/modules/vendor/wallet
 */

export type CommissionSplitType = 'DIRECT_85_15' | 'TRI_PARTY_70_15_15';
export type LedgerStatus = 'SETTLED' | 'PENDING' | 'FAILED';

export interface BillingSummary {
  billingCycle: string;
  cycleStartDate?: string;
  cycleEndDate?: string;
  cycleCommission?: number;
  allTimePlatformCommission?: number;
  totalPlatformCommission: number;
  totalCrewPayoutsPending: number;
  totalVendorRetainersPending: number;
  cycleCrewPayoutsPending?: number;
  cycleVendorRetainersPending?: number;
  totalEscrowHeld?: number;
  isCycleScoped?: boolean;
}

export interface BillingSummaryFilters {
  cycle?: string;
}

export interface GlobalLedgerQueryFilters {
  page?: number;
  limit?: number;
  startDate?: string;
  endDate?: string;
  status?: 'SETTLED' | 'PENDING';
}

export interface GlobalLedgerResponse {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  transactions: LedgerTransaction[];
}

export interface LedgerTransaction {
  id: string;
  bookingId: string;
  bookingCode?: string | null;
  crewProfileId?: string;
  crewName?: string | null;
  tripAmount: number;
  crewShare: number;
  vendorShare?: number;
  platformCommission: number;
  splitType: CommissionSplitType;
  status: LedgerStatus;
  createdAt: string;
}

export type PayoutStatus = 'PROCESSING' | 'PAID' | 'FAILED' | 'REVERSED';
export type PayoutMode = 'MANUAL' | 'IMPS' | 'NEFT' | 'RTGS' | 'UPI';

export interface PayoutConfigResponse {
  provider: 'razorpayx';
  autoEnabled: boolean;
  minPayoutAmount: number;
}

export interface AutoPayoutDto {
  mode?: 'IMPS' | 'NEFT' | 'RTGS';
  periodStart: string;
  periodEnd: string;
  earningIds?: string[];
  referenceNote?: string;
}

export interface AutoPayoutResponse {
  success: boolean;
  payout: {
    id: string;
    providerPayoutId: string;
    status: PayoutStatus;
    mode: PayoutMode;
    utr?: string | null;
    amountPaid: number;
    jobsSettled: number;
  };
}

export interface PendingCrewPayout {
  crewProfileId: string;
  fullName: string | null;
  email: string | null;
  phoneNumber: string | null;
  pendingAmount: number;
  pendingJobs: number;
  bankAccountMasked: string | null;
  bankAccountName?: string | null;
  bankIfscCode?: string | null;
  bankDetailsComplete?: boolean;
}

export interface PendingCrewPayoutsResponse {
  total: number;
  crews: PendingCrewPayout[];
}

export interface BackendPendingVendorPayout {
  vendorProfileId: string;
  agencyName: string;
  companyName?: string;
  tradeName?: string;
  city?: string;
  state?: string;
  contactPerson?: string;
  gstin?: string;
  email?: string | null;
  phoneNumber?: string | null;
  bankAccountMasked?: string | null;
  pendingAmount: number;
  pendingTripsCount: number;
  pendingTrips?: number;
}

export interface PendingVendorPayoutsResponse {
  total: number;
  vendors: BackendPendingVendorPayout[];
}

export interface MarkCrewPaidDto {
  periodStart: string; // ISO 8601 string (Required)
  periodEnd: string;   // ISO 8601 string (Required)
  earningIds?: string[];
  referenceNote?: string;
}

export interface MarkCrewPaidResponse {
  success: boolean;
  payout: {
    id: string;
    amountPaid: number;
    jobsSettled: number;
    referenceNote?: string;
    paidAt: string;
  };
}

export interface MarkVendorPaidDto {
  earningIds?: string[];
  referenceNote?: string;
}

export interface SettleVendorPayoutResponse {
  success: boolean;
  payoutId: string;
  agencyName: string;
  amountSettled: number;
  tripsSettled: number;
  reference?: string;
}

export interface CrewPayoutRecord {
  id: string;
  amount: number | string;
  referenceNote?: string | null;
  status?: PayoutStatus;
  mode?: PayoutMode;
  utr?: string | null;
  providerPayoutId?: string | null;
  failureReason?: string | null;
  periodStart: string;
  periodEnd: string;
  paidAt: string;
  createdAt?: string;
  paidByAdmin?: {
    id: string;
    name?: string | null;
    firstName?: string;
    lastName?: string;
  };
  earnings?: Array<{
    earningId?: string;
    id?: string;
    bookingCode?: string | null;
    netEarnings: number | string;
    booking?: { bookingCode?: string };
  }>;
}

export interface AdminPayoutRecordItem {
  id: string;
  crewProfileId: string;
  crewName: string;
  phoneNumber: string | null;
  email: string | null;
  bankAccountMasked: string | null;
  bankIfscCode: string | null;
  amount: number;
  referenceNote: string | null;
  status: PayoutStatus;
  mode: PayoutMode;
  utr: string | null;
  providerPayoutId: string | null;
  failureReason: string | null;
  jobsCount: number;
  periodStart: string;
  periodEnd: string;
  paidAt: string;
  createdAt: string;
  paidByAdmin: {
    id: string;
    name: string | null;
  };
}

export interface AdminPayoutRecordsResponse {
  total: number;
  processingCount: number;
  records: AdminPayoutRecordItem[];
}

export interface ReconcilePayoutResponse {
  ok: boolean;
  payoutRecordId: string;
  providerPayoutId: string;
  status: 'PROCESSING' | 'PAID' | 'FAILED';
  rawStatus: string;
  utr: string | null;
}

export interface CrewPayoutHistoryResponse {
  crewProfile: {
    id: string;
    fullName: string | null;
  };
  total: number;
  totalPaid: number;
  payouts: CrewPayoutRecord[];
}

export interface VendorWalletSummaryResponse {
  agencyName: string;
  wallet: {
    pendingBalance: number;
    pendingTripsCount: number;
    totalPaidOut: number;
    lifetimeEarnings: number;
    lifetimeTripsCount: number;
  };
}
