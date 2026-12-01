export type CrewServiceType = 'DRIVER' | 'MECHANIC';

export type CrewLiveStatus = 'ON_TRIP' | 'IDLE' | 'OFFLINE';

export type BookingStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'ARRIVED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'SCHEDULED';

export type LiveLocationAvailability = 'available' | 'unavailable';

export interface CrewCoordinateLocation {
  latitude: number;
  longitude: number;
  speed?: number | null;
  heading?: number | null;
  updatedAt: string | null;
}

export interface SurveillanceCrewMember {
  id: string;
  telemetryCrewId?: string;
  fullName: string | null;
  serviceType: CrewServiceType;
  isOnline: boolean;
  isBusy: boolean;
  avgRating: number | string;
  user: {
    phoneNumber: string | null;
  };
  liveStatus: CrewLiveStatus;
  location: CrewCoordinateLocation | null;
  activeBookingId?: string | null;
  activeBookingCode: string | null;
  activeBookingStatus?: BookingStatus | null;
}

export interface SurveillanceListResponse {
  total: number;
  liveLocation: LiveLocationAvailability;
  data: SurveillanceCrewMember[];
}

export interface SurveillanceCrewDetailResponse {
  id: string;
  telemetryCrewId?: string;
  fullName: string | null;
  serviceType: CrewServiceType;
  kycStatus: string;
  isOnline: boolean;
  isBusy: boolean;
  user: {
    isActive: boolean;
    phoneNumber: string | null;
  };
  liveStatus: CrewLiveStatus;
  location: CrewCoordinateLocation | null;
  activeBookingId?: string | null;
  activeBookingCode: string | null;
  activeBookingStatus?: BookingStatus | null;
  liveLocation: LiveLocationAvailability;
}

export interface CrewProfileDocument {
  id: string;
  docType: string;
  fileUrl: string;
  docUrl: string | null;
  status: string;
  rejectionReason: string | null;
  isLocked: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CrewProfileDetailsResponse {
  id: string;
  telemetryCrewId: string | null;
  fullName: string | null;
  profilePhotoUrl: string | null;
  avgRating: number | string;
  totalJobsCompleted: number;
  serviceType: CrewServiceType;
  kycStatus: string;
  isOnline: boolean;
  isBusy: boolean;
  submittedAt: string | null;
  verifiedAt: string | null;
  rejectionReason: string | null;
  hasBankDetails?: boolean;
  bankAccountLast4?: string | null;
  createdAt: string;
  updatedAt: string;
  user: {
    email: string | null;
    phoneNumber: string | null;
    firstName?: string | null;
    lastName?: string | null;
    city?: string | null;
    isActive: boolean;
  } | null;
  vendorProfile?: {
    id: string;
    companyName: string;
    status: string;
  } | null;
  activeBooking?: {
    id: string;
    bookingCode: string;
    status: BookingStatus;
    serviceType: CrewServiceType | null;
    pickupAddress: string | null;
    createdAt: string | null;
  } | null;
  documents: CrewProfileDocument[];
}

export interface AdminBookingDetailResponse {
  id: string;
  bookingCode: string;
  status: BookingStatus;
  operationalStatus: CrewLiveStatus;
  serviceType: CrewServiceType;
  pickup: {
    address: string;
    latitude: number;
    longitude: number;
  };
  dropoff: {
    address: string | null;
    latitude: number | null;
    longitude: number | null;
  } | null;
  distanceKm: number | null;
  durationMinutes: number | null;
  estimatedFare: number;
  finalFare: number | null;
  paymentStatus: string;
  estimatedArrivalMinutes: number | null;
  scheduledAt: string | null;
  acceptedAt: string | null;
  arrivedAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  cancelReason: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
  customer: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    phoneNumber: string | null;
  };
  crewProfile: {
    id: string;
    telemetryCrewId: string;
    fullName: string | null;
    serviceType: CrewServiceType;
    kycStatus: string;
    isOnline: boolean;
    isBusy: boolean;
    avgRating: number;
    totalJobsCompleted: number;
    phoneNumber: string | null;
    isActive: boolean;
  } | null;
  vehicle: {
    source: 'CustomerVehicle' | 'CustomerCar';
    registrationNumber: string;
    maker: string | null;
    model: string | null;
    fuelType: string | null;
    nickname: string | null;
    vehicleCategory: string | null;
    isDefault: boolean;
  } | null;
  rating: {
    ratingStars: number;
    feedbackComment: string | null;
    createdAt: string;
  } | null;
}

export interface MapsHealthResponse {
  status: 'ok' | 'degraded';
  mapsService: 'connected' | 'not_ready' | 'unreachable';
}

export interface CrewLocationUpdateEvent {
  crewId: string;
  latitude: number;
  longitude: number;
  speed?: number | null;
  heading?: number | null;
  serviceType: CrewServiceType | null;
  isOnline: true;
  activeBookingId: string | null;
  updatedAt: string;
}

export interface CrewLocationOfflineEvent {
  crewId: string;
  isOnline: false;
  updatedAt: string;
}

export interface BookingStatusUpdateEvent {
  eventId: string;
  bookingId: string;
  bookingCode: string;
  crewId: string | null;
  crewProfileId: string | null;
  previousCrewId?: string | null;
  previousCrewProfileId?: string | null;
  status: BookingStatus;
  operationalStatus: CrewLiveStatus;
  activeBookingId: string | null;
  activeBookingCode: string | null;
  sequence: number;
  updatedAt: string;
}

export type SocketConnectionStatus =
  | 'connected'
  | 'reconnecting'
  | 'disconnected';

export interface LiveMapFilters {
  serviceType: 'ALL' | CrewServiceType;
  liveStatus: 'ALL' | CrewLiveStatus;
  searchQuery: string;
}

export interface LiveMapMetrics {
  totalCrew: number;
  driverCount: number;
  mechanicCount: number;
  onlineCount: number;
  onTripCount: number;
  idleCount: number;
  offlineCount: number;
  gpsActiveCount: number;
}
