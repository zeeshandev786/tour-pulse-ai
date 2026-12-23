import type { Types } from 'mongoose';
import type { Response } from 'express';
import { DateTime } from 'luxon';
import { stringify } from 'csv-stringify';
import { roundTo1 } from '@tourpulse/shared';
import { AppError } from '../../lib/errors.js';
import { getAgentMileageRateCents } from '../users/users.service.js';
import { Client } from '../clients/client.model.js';
import { Tour, type TourDoc } from '../tours/tour.model.js';

const METERS_PER_MILE = 1609.344;
const MAX_RANGE_DAYS = 400;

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

function defaultRange(): { from: string; to: string } {
  const now = DateTime.now();
  return { from: now.startOf('year').toISODate() as string, to: now.endOf('year').toISODate() as string };
}

function assertRange(from: string, to: string): void {
  const days = DateTime.fromISO(to).diff(DateTime.fromISO(from), 'days').days;
  if (days < 0 || days > MAX_RANGE_DAYS) {
    throw new AppError('VALIDATION_ERROR', `The date range must be between 0 and ${MAX_RANGE_DAYS} days`);
  }
}

async function loadRows(agentId: Types.ObjectId | string, from: string, to: string, rateCents: number | null, tourIds?: string[]): Promise<MileageRowDTO[]> {
  const tours = await Tour.find({
    agentId,
    status: 'completed',
    localDate: { $gte: from, $lte: to },
    ...(tourIds && { _id: { $in: tourIds } }),
  }).sort({ localDate: 1 });

  const clientIds = [...new Set(tours.map((t) => t.clientId?.toString()).filter((id): id is string => Boolean(id)))];
  const clients = clientIds.length ? await Client.find({ _id: { $in: clientIds }, agentId }) : [];
  const clientNames = new Map(clients.map((c) => [c._id.toString(), c.fullName]));

  return tours.map((tour) => toRow(tour, rateCents, clientNames));
}

function toRow(tour: TourDoc, rateCents: number | null, clientNames: Map<string, string>): MileageRowDTO {
  const plannedMiles = tour.metrics ? roundTo1(tour.metrics.distanceMeters / METERS_PER_MILE) : 0;
  const overrideMiles = tour.mileage.overrideMiles ?? null;
  const effectiveMiles = overrideMiles ?? plannedMiles;
  return {
    tourId: tour._id.toString(),
    localDate: tour.localDate,
    title: tour.title,
    clientName: tour.clientId ? (clientNames.get(tour.clientId.toString()) ?? null) : null,
    startAddress: tour.startLocation.formattedAddress,
    stopAddresses: tour.stops.map((s) => s.propertySnapshot.formattedAddress),
    returnToStart: tour.returnToStart,
    plannedMiles,
    overrideMiles,
    effectiveMiles,
    estimatedDeductionCents: rateCents != null ? Math.round(effectiveMiles * rateCents) : null,
  };
}

export async function getMileageReport(
  agentId: Types.ObjectId | string,
  fromInput?: string,
  toInput?: string,
  tourIds?: string[],
): Promise<MileageReportDTO> {
  const defaults = fromInput || toInput ? null : defaultRange();
  const from = fromInput ?? defaults!.from;
  const to = toInput ?? defaults!.to;
  assertRange(from, to);

  const rateCents = await getAgentMileageRateCents(agentId);
  const rows = await loadRows(agentId, from, to, rateCents, tourIds);

  const miles = roundTo1(rows.reduce((sum, r) => sum + r.effectiveMiles, 0));
  const estimatedDeductionCents =
    rateCents != null ? rows.reduce((sum, r) => sum + (r.estimatedDeductionCents ?? 0), 0) : null;

  return { from, to, rateCents, rows, totals: { tours: rows.length, miles, estimatedDeductionCents } };
}

/** Prefixes leading =, +, -, @ with an apostrophe so spreadsheet apps never treat a cell as a formula. */
function csvSafe(value: string): string {
  return /^[=+\-@]/.test(value) ? `'${value}` : value;
}

function centsToDollarsString(cents: number | null): string {
  return cents == null ? '' : (cents / 100).toFixed(2);
}

export async function streamMileageCsv(
  agentId: Types.ObjectId | string,
  fromInput: string | undefined,
  toInput: string | undefined,
  res: Response,
  tourIds?: string[],
): Promise<void> {
  const report = await getMileageReport(agentId, fromInput, toInput, tourIds);

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="tourpulse-mileage-${report.from}_${report.to}.csv"`);
  res.write('﻿');

  const stringifier = stringify({
    header: true,
    columns: [
      'Date',
      'Tour',
      'Client',
      'Start address',
      'Stops',
      'Return to start',
      'Planned miles',
      'Adjusted miles',
      'Miles',
      'Rate ($/mile)',
      'Estimated deduction ($)',
      'Purpose',
    ],
    record_delimiter: '\r\n',
    cast: { string: (value) => csvSafe(value) },
  });
  stringifier.pipe(res);

  for (const row of report.rows) {
    stringifier.write([
      row.localDate,
      row.title,
      row.clientName ?? '',
      row.startAddress,
      row.stopAddresses.join('; '),
      row.returnToStart ? 'Yes' : 'No',
      row.plannedMiles.toFixed(1),
      row.overrideMiles != null ? row.overrideMiles.toFixed(1) : '',
      row.effectiveMiles.toFixed(1),
      report.rateCents != null ? (report.rateCents / 100).toFixed(2) : '',
      centsToDollarsString(row.estimatedDeductionCents),
      'Real estate property showings',
    ]);
  }
  stringifier.write([
    'TOTAL',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    report.totals.miles.toFixed(1),
    '',
    centsToDollarsString(report.totals.estimatedDeductionCents),
    '',
  ]);
  stringifier.end();
}
