import { Schema, model, type HydratedDocument, type InferSchemaType } from 'mongoose';
import { geoPointSchema, locationSchema } from '../../lib/location.schema.js';
import { TOUR_STATUSES, ORDER_MODES, STOP_STATUSES, SHOWING_REQUEST_STATUSES, SHOWING_REQUEST_CHANNELS } from '@tourpulse/shared';

const propertySnapshotSchema = new Schema(
  {
    formattedAddress: { type: String, required: true },
    label: { type: String, default: null },
    point: { type: geoPointSchema, required: true },
  },
  { _id: false },
);

const timeWindowSchema = new Schema({ from: { type: Date, required: true }, to: { type: Date, required: true } }, { _id: false });

const showingRequestSchema = new Schema(
  {
    status: { type: String, enum: SHOWING_REQUEST_STATUSES, required: true, default: 'not_requested' },
    channel: { type: String, enum: SHOWING_REQUEST_CHANNELS, default: null },
    updatedAt: { type: Date, default: null },
  },
  { _id: false },
);

const tourStopSchema = new Schema(
  {
    propertyId: { type: Schema.Types.ObjectId, required: true, ref: 'Property' },
    entryIndex: { type: Number, required: true },
    propertySnapshot: { type: propertySnapshotSchema, required: true },
    durationMinutes: { type: Number, required: true, min: 5, max: 180 },
    window: { type: timeWindowSchema, default: null },
    plannedArrivalAt: { type: Date, default: null },
    plannedStartAt: { type: Date, default: null },
    plannedEndAt: { type: Date, default: null },
    waitMinutes: { type: Number, required: true, default: 0 },
    driveSecondsFromPrev: { type: Number, default: null },
    distanceMetersFromPrev: { type: Number, default: null },
    status: { type: String, enum: STOP_STATUSES, required: true, default: 'pending' },
    statusChangedAt: { type: Date, default: null },
    showingRequest: { type: showingRequestSchema, required: true, default: () => ({}) },
    agentNotes: { type: String, default: null, maxlength: 1000 },
  },
  { timestamps: false },
);

const violationSchema = new Schema(
  {
    stopId: { type: String, default: null },
    kind: { type: String, enum: ['window_start_after_close', 'past_midnight'], required: true },
    lateMinutes: { type: Number, required: true },
  },
  { _id: false },
);

const tourMetricsSchema = new Schema(
  {
    driveSeconds: { type: Number, required: true },
    distanceMeters: { type: Number, required: true },
    baselineDriveSeconds: { type: Number, required: true },
    baselineDistanceMeters: { type: Number, required: true },
    savedDriveSeconds: { type: Number, required: true },
    savedDistanceMeters: { type: Number, required: true },
    showingsCount: { type: Number, required: true },
    computedAt: { type: Date, required: true },
    trafficAware: { type: Boolean, required: true },
  },
  { _id: false },
);

const routeMatrixSchema = new Schema(
  {
    nodeKeys: { type: [String], required: true },
    // Mixed rather than [[Number]]: Mongoose infers nested number arrays as a DocumentArray of
    // subdocuments, not plain number[][]. RouteMatrixDoc below carries the real shape instead.
    durationsSec: { type: Schema.Types.Mixed, required: true },
    distancesM: { type: Schema.Types.Mixed, required: true },
    departureTime: { type: Date, required: true },
    trafficAware: { type: Boolean, required: true },
    computedAt: { type: Date, required: true },
  },
  { _id: false },
);
type RouteMatrixDoc = {
  nodeKeys: string[];
  durationsSec: number[][];
  distancesM: number[][];
  departureTime: Date;
  trafficAware: boolean;
  computedAt: Date;
};

const mileageSchema = new Schema({ overrideMiles: { type: Number, default: null } }, { _id: false });

const tourSchema = new Schema(
  {
    agentId: { type: Schema.Types.ObjectId, required: true, ref: 'User' },
    clientId: { type: Schema.Types.ObjectId, ref: 'Client', default: null },
    title: { type: String, required: true, maxlength: 120 },
    localDate: { type: String, required: true },
    timezone: { type: String, required: true },
    startAt: { type: Date, required: true },
    endAt: { type: Date, default: null },
    startLocation: { type: locationSchema, required: true },
    returnToStart: { type: Boolean, required: true },
    bufferMinutes: { type: Number, required: true },
    status: { type: String, enum: TOUR_STATUSES, required: true, default: 'draft' },
    orderMode: { type: String, enum: ORDER_MODES, required: true, default: 'entry' },
    stops: { type: [tourStopSchema], required: true, validate: (v: unknown[]) => v.length >= 1 && v.length <= 12 },
    needsRecompute: { type: Boolean, required: true, default: true },
    feasible: { type: Boolean, required: true, default: true },
    violations: { type: [violationSchema], required: true, default: [] },
    metrics: { type: tourMetricsSchema, default: null },
    routeMatrix: { type: routeMatrixSchema, default: null },
    polyline: { type: String, default: null },
    mileage: { type: mileageSchema, required: true, default: () => ({}) },
    completedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
  },
  { timestamps: true, optimisticConcurrency: true },
);

tourSchema.index({ agentId: 1, localDate: 1, startAt: 1 });
tourSchema.index({ agentId: 1, status: 1, endAt: 1 });
tourSchema.index({ status: 1, endAt: 1 });

export type TourAttrs = Omit<InferSchemaType<typeof tourSchema>, 'routeMatrix'> & { routeMatrix: RouteMatrixDoc | null };
export type TourDoc = HydratedDocument<TourAttrs>;
export type TourStopDoc = TourDoc['stops'][number];

export const Tour = model<TourAttrs>('Tour', tourSchema, 'tours');
