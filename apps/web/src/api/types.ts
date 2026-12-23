// Response shapes mirror 04_api.md exactly. The backend doesn't export its mapper output types as
// a package, so these are the frontend's own copy of the contract (input schemas ARE shared, via
// @tourpulse/shared's zod types).
import type { NavApp } from '@tourpulse/shared';

export type LocationDTO = {
  placeId: string | null;
  formattedAddress: string;
  street: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  lat: number;
  lng: number;
};

export type PreferencesDTO = {
  workingHours: { days: number[]; start: string; end: string };
  bufferMinutes: number;
  defaultShowingMinutes: number;
  startLocation: LocationDTO | null;
  returnToStartDefault: boolean;
  navApp: NavApp;
  mileageRateCents: number | null;
};

export type UserDTO = {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  brokerageName: string | null;
  timezone: string;
  subscriptionTier: 'solo' | 'top_producer' | 'team';
  preferences: PreferencesDTO;
  onboarding: { completedAt: string | null; demoViewedAt: string | null };
};

export type ClientDTO = {
  id: string;
  fullName: string;
  phone: string | null;
  email: string | null;
  notes: string | null;
  archived: boolean;
};

export type ListingAgentDTO = {
  name: string | null;
  phone: string | null;
  email: string | null;
  brokerage: string | null;
} | null;

export type PropertySummaryDTO = {
  id: string;
  label: string | null;
  location: LocationDTO;
  mlsNumber: string | null;
  hasLockbox: boolean;
  hasGate: boolean;
  listingAgent: ListingAgentDTO;
  archived: boolean;
  updatedAt: string;
};

export type PropertyDTO = PropertySummaryDTO & {
  lockboxCode: string | null;
  gateCode: string | null;
  showingInstructions: string | null;
};

export type StopStatus = 'pending' | 'done' | 'skipped';
export type ShowingRequestStatus = 'not_requested' | 'requested' | 'approved' | 'declined';

export type StopDTO = {
  id: string;
  propertyId: string;
  entryIndex: number;
  property: {
    label: string | null;
    formattedAddress: string;
    lat: number;
    lng: number;
    hasLockbox: boolean;
    hasGate: boolean;
    lockboxCode?: string | null;
    gateCode?: string | null;
    showingInstructions: string | null;
    listingAgent: ListingAgentDTO;
    archived: boolean;
  };
  durationMinutes: number;
  window: { from: string; to: string } | null;
  plannedArrivalAt: string | null;
  plannedStartAt: string | null;
  plannedEndAt: string | null;
  waitMinutes: number;
  driveMinutesFromPrev: number | null;
  distanceMilesFromPrev: number | null;
  status: StopStatus;
  showingRequest: {
    status: ShowingRequestStatus;
    channel: 'sms' | 'email' | null;
    updatedAt: string | null;
  };
  agentNotes: string | null;
};

export type TourStatus = 'draft' | 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
export type OrderMode = 'entry' | 'optimized' | 'manual';

export type TourDTO = {
  id: string;
  title: string;
  client: ClientDTO | null;
  localDate: string;
  timezone: string;
  startTime: string;
  startAt: string;
  endAt: string | null;
  suggestedStartAt: string | null;
  startLocation: LocationDTO;
  returnToStart: boolean;
  bufferMinutes: number;
  status: TourStatus;
  orderMode: OrderMode;
  needsRecompute: boolean;
  feasible: boolean;
  violations: { stopId: string | null; kind: string; lateMinutes: number }[];
  stops: StopDTO[];
  metrics: {
    driveMinutes: number;
    miles: number;
    baselineDriveMinutes: number;
    baselineMiles: number;
    savedDriveMinutes: number;
    savedMiles: number;
    showingsCount: number;
    trafficAware: boolean;
    computedAt: string;
  } | null;
  polyline: string | null;
  routeMatrix: { nodeKeys: string[]; durationsSec: number[][]; distancesM: number[][] } | null;
  mileage: {
    plannedMiles: number | null;
    overrideMiles: number | null;
    effectiveMiles: number | null;
  };
  createdAt: string;
  updatedAt: string;
};

export type TourSummaryDTO = Pick<
  TourDTO,
  | 'id'
  | 'title'
  | 'client'
  | 'localDate'
  | 'startTime'
  | 'startAt'
  | 'endAt'
  | 'status'
  | 'feasible'
  | 'needsRecompute'
> & { stopsCount: number; savedDriveMinutes: number | null; firstAddress: string | null };

export type OptimizationSummary = {
  method: 'exact' | 'exact_soft';
  feasible: boolean;
  savedDriveMinutes: number;
  savedMiles: number;
  driveMinutes: number;
  baselineDriveMinutes: number;
  googleCalls: { matrixElements: number; routes: number };
  durationMs: number;
};

export type Paginated<T> = { items: T[]; page: number; limit: number; total: number };

export type StatsTotalsDTO = {
  toursCount: number;
  showingsCount: number;
  driveMinutes: number;
  savedDriveMinutes: number;
  milesDriven: number;
  milesSaved: number;
};
export type StatsSummaryDTO = StatsTotalsDTO & {
  period: 'week' | 'month' | 'year' | 'all';
  from: string | null;
  to: string | null;
  /** Same-length period right before this one; null for all-time. */
  previous: StatsTotalsDTO | null;
};
export type StatsInsightsDTO = {
  period: StatsSummaryDTO['period'];
  granularity: 'day' | 'month';
  series: {
    key: string;
    tours: number;
    miles: number;
    driveMinutes: number;
    savedMinutes: number;
  }[];
  byWeekday: { weekday: number; tours: number; miles: number }[];
  topProperties: { address: string; label: string | null; visits: number }[];
  showings: { done: number; skipped: number };
  longestTour: { title: string; localDate: string; miles: number } | null;
};
export type StatsMonthDTO = {
  month: string;
  toursCount: number;
  savedDriveMinutes: number;
  milesDriven: number;
  milesSaved: number;
};

export type MileageRowDTO = {
  tourId: string;
  localDate: string;
  title: string;
  clientName: string | null;
  startAddress: string;
  stopAddresses: string[];
  returnToStart: boolean;
  plannedMiles: number;
  overrideMiles: number | null;
  effectiveMiles: number;
  estimatedDeductionCents: number | null;
};
export type MileageReportDTO = {
  from: string;
  to: string;
  rateCents: number | null;
  rows: MileageRowDTO[];
  totals: { tours: number; miles: number; estimatedDeductionCents: number | null };
};

export type PublicConfigDTO = {
  mapsBrowserKey: string;
  mapsMapId: string;
  maxStopsPerTour: number;
  trafficAware: boolean;
};

export type AutocompleteSuggestion = {
  placeId: string;
  mainText: string;
  secondaryText: string;
  fullText: string;
};
