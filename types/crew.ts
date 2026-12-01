export type CrewManagementTab = 'pending' | 'roster';

export type CrewServiceFilter = 'ALL' | 'DRIVER' | 'MECHANIC';
export type CrewDutyStatusFilter = 'ALL' | 'ONLINE' | 'OFFLINE';
export type CrewOnboardingType = 'FREELANCE' | 'VENDOR_FLEET';
export type CrewOnboardingFilter = 'ALL' | CrewOnboardingType;

export interface PendingCrewDocument {
  type: string;
  url: string;
  verified: boolean;
  status?: string;
}

export interface PendingCrew {
  id: string;
  name: string;
  role: 'DRIVER' | 'MECHANIC';
  onboardingType: 'FREELANCE' | 'VENDOR_AFFILIATED' | 'VENDOR_FLEET';
  kycStatus?: string;
  phoneNumber: string;
  createdAt: string;
  documents: PendingCrewDocument[];
}

export interface PendingKycState {
  selectedRole: CrewServiceFilter;
  search: string;
  page: number;
}

export interface ActiveRosterState {
  search: string;
  serviceType: CrewServiceFilter;
  dutyStatus: CrewDutyStatusFilter;
  onboardingType: CrewOnboardingFilter;
  page: number;
  limit: number;
}

export type CrewServiceType = 'DRIVER' | 'MECHANIC';

export interface CrewRosterUser {
  phoneNumber: string | null;
  email: string | null;
  isActive?: boolean;
}

export interface CrewRosterVendor {
  id: string;
  companyName: string;
  tradeName: string | null;
  status: string;
}

export interface CrewRosterDocumentSummary {
  id: string;
  docType: string;
  status: string;
}

export interface CrewRosterItem {
  id: string;
  fullName: string | null;
  serviceType: CrewServiceType;
  kycStatus: string;
  onboardingType?: CrewOnboardingType;
  isOnline?: boolean;
  isBusy?: boolean;
  avgRating?: string | number;
  totalJobsCompleted?: number;
  submittedAt: string | null;
  verifiedAt?: string | null;
  createdAt?: string;
  suspensionReason?: string | null;
  suspendedAt?: string | null;
  vendorProfileId?: string | null;
  vendorProfile?: CrewRosterVendor | null;
  user: CrewRosterUser;
  documents: CrewRosterDocumentSummary[];
}

export interface PaginatedCrewResponse {
  data: CrewRosterItem[];
  total: number;
  page: number;
  limit: number;
}

export interface CrewRosterQueryParams {
  page: number;
  limit: number;
  serviceType?: CrewServiceFilter;
  dutyStatus?: CrewDutyStatusFilter;
  onboardingType?: CrewOnboardingFilter;
  search?: string;
}

export interface CrewProfileDocument {
  id: string;
  docType: string;
  status: string;
  rejectionReason: string | null;
  isLocked: boolean;
  fileUrl: string;
  docUrl: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CrewDetailsVendor {
  id: string;
  companyName: string;
  tradeName: string | null;
  status: string;
  city?: string | null;
}

export interface CrewVehicleInfo {
  registrationNumber?: string | null;
  make?: string | null;
  model?: string | null;
  type?: string | null;
}

export interface CrewDetails {
  id: string;
  userId: string;
  fullName: string | null;
  profilePhotoUrl?: string | null;
  avgRating: string | number | null;
  totalJobsCompleted: number | null;
  serviceType: CrewServiceType;
  kycStatus: string;
  isOnline: boolean;
  isBusy: boolean;
  submittedAt: string | null;
  verifiedAt: string | null;
  rejectionReason: string | null;
  suspensionReason?: string | null;
  suspendedAt?: string | null;
  onboardingType: CrewOnboardingType;
  vendorProfileId: string | null;
  vendorProfile?: CrewDetailsVendor | null;
  vehicle?: CrewVehicleInfo | null;
  createdAt: string;
  updatedAt?: string;
  user: {
    id: string;
    email: string | null;
    phoneNumber: string | null;
    isActive: boolean;
  };
  documents: CrewProfileDocument[];
}

export type UpdateCrewStatusPayload =
  | { isActive: false; suspensionReason: string }
  | { isActive: true };

export interface UpdateCrewStatusResponse {
  id: string;
  userId: string;
  isActive: boolean;
  isOnline: boolean;
  isBusy: boolean;
  suspensionReason: string | null;
  suspendedAt: string | null;
  suspendedById: string | null;
}
