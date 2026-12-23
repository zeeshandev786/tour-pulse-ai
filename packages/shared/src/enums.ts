export const TOUR_STATUSES = ['draft', 'scheduled', 'in_progress', 'completed', 'cancelled'] as const;
export type TourStatus = (typeof TOUR_STATUSES)[number];

export const ORDER_MODES = ['entry', 'optimized', 'manual'] as const;
export type OrderMode = (typeof ORDER_MODES)[number];

export const STOP_STATUSES = ['pending', 'done', 'skipped'] as const;
export type StopStatus = (typeof STOP_STATUSES)[number];

export const SHOWING_REQUEST_STATUSES = ['not_requested', 'requested', 'approved', 'declined'] as const;
export type ShowingRequestStatus = (typeof SHOWING_REQUEST_STATUSES)[number];

export const SHOWING_REQUEST_CHANNELS = ['sms', 'email'] as const;
export type ShowingRequestChannel = (typeof SHOWING_REQUEST_CHANNELS)[number];

export const NAV_APPS = ['google', 'apple', 'waze'] as const;
export type NavApp = (typeof NAV_APPS)[number];

export const VIOLATION_KINDS = ['window_start_after_close', 'past_midnight'] as const;
export type ViolationKind = (typeof VIOLATION_KINDS)[number];

export const STATS_PERIODS = ['week', 'month', 'year', 'all'] as const;
export type StatsPeriod = (typeof STATS_PERIODS)[number];

export const EMAIL_PROVIDERS = ['console', 'resend', 'smtp'] as const;
export type EmailProvider = (typeof EMAIL_PROVIDERS)[number];

export const OPTIMIZATION_METHODS = ['exact', 'exact_soft'] as const;
export type OptimizationMethod = (typeof OPTIMIZATION_METHODS)[number];
