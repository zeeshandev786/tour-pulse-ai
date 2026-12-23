import type { Types } from 'mongoose';
import type {
  PropertyCreateInput,
  PropertyListQuery,
  PropertyUpdateInput,
} from '@tourpulse/shared';
import { AppError } from '../../lib/errors.js';
import { isValidObjectId } from '../../lib/object-id.js';
import { encryptSecret, decryptSecret } from '../../lib/crypto.js';
import { paginate, type Paginated } from '../../lib/pagination.js';
import { geoService } from '../geo/geo.service.js';
import { Property, type PropertyDoc } from './property.model.js';

// tours.service registers itself here at startup to react to address changes, without properties
// importing tours.service directly (that would create a properties <-> tours import cycle).
let onLocationChanged:
  | ((
      agentId: Types.ObjectId | string,
      propertyId: string,
      snapshot: PropertyDoc['location'],
    ) => Promise<number>)
  | null = null;
export function onPropertyLocationChanged(
  hook: (
    agentId: Types.ObjectId | string,
    propertyId: string,
    snapshot: PropertyDoc['location'],
  ) => Promise<number>,
): void {
  onLocationChanged = hook;
}

export type ListPropertiesQuery = PropertyListQuery;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listProperties(
  agentId: Types.ObjectId | string,
  q: ListPropertiesQuery,
): Promise<Paginated<PropertyDoc>> {
  const filter: Record<string, unknown> = { agentId };
  if (!q.includeArchived) filter.archivedAt = null;
  if (q.q && q.q.trim().length >= 2) {
    // $text can't be combined inside $or, so MLS # search also uses the same prefix regex.
    const pattern = new RegExp(`^${escapeRegExp(q.q.trim())}`, 'i');
    filter.$or = [
      { 'location.formattedAddress': pattern },
      { label: pattern },
      { mlsNumber: pattern },
    ];
  }
  if (q.city) filter['location.city'] = q.city;
  if (q.hasLockbox) filter.lockboxCode = { $ne: null };
  if (q.hasGate) filter.gateCode = { $ne: null };

  const field = {
    updated: 'updatedAt',
    address: 'location.formattedAddress',
    city: 'location.city',
  }[q.sort];
  const dir = (q.order ?? (q.sort === 'updated' ? 'desc' : 'asc')) === 'asc' ? 1 : -1;
  // Grouping = city-major order; the client draws a header whenever the city changes.
  // ponytail: no collation, so sorting is case-sensitive; add a collation if mixed-case data shows up.
  const sort: Record<string, 1 | -1> = q.groupBy ? { 'location.city': 1 } : {};
  sort[field] ??= dir;
  sort._id = 1; // stable pages when sort keys tie
  return paginate(Property, filter, q, sort);
}

export async function listCities(agentId: Types.ObjectId | string): Promise<string[]> {
  const cities = await Property.distinct('location.city', { agentId, archivedAt: null });
  return cities.filter((c): c is string => !!c).sort((a, b) => a.localeCompare(b));
}

export async function createProperty(
  agentId: Types.ObjectId | string,
  input: PropertyCreateInput,
): Promise<PropertyDoc> {
  const location = await geoService.resolvePlace(input.location);

  const existing = await Property.findOne({
    agentId,
    'location.placeId': location.placeId,
    archivedAt: null,
  });
  if (existing) {
    throw new AppError('PROPERTY_DUPLICATE', 'You already saved this address', {
      existingId: existing._id.toString(),
    });
  }

  return Property.create({
    agentId,
    location,
    label: input.label ?? null,
    mlsNumber: input.mlsNumber ?? null,
    lockboxCode: input.lockboxCode ? encryptSecret(input.lockboxCode) : null,
    gateCode: input.gateCode ? encryptSecret(input.gateCode) : null,
    showingInstructions: input.showingInstructions ?? null,
    listingAgent: input.listingAgent ?? null,
  });
}

export async function getProperty(
  agentId: Types.ObjectId | string,
  id: string,
): Promise<PropertyDoc> {
  if (!isValidObjectId(id)) throw new AppError('NOT_FOUND', 'Not found');
  const property = await Property.findOne({ _id: id, agentId });
  if (!property) throw new AppError('NOT_FOUND', 'Not found');
  return property;
}

export async function updateProperty(
  agentId: Types.ObjectId | string,
  id: string,
  input: PropertyUpdateInput,
): Promise<PropertyDoc> {
  const property = await getProperty(agentId, id);

  let locationChanged = false;
  if (input.location) {
    const location = await geoService.resolvePlace(input.location);
    if (location.placeId !== property.location.placeId) locationChanged = true;
    property.location = location;
  }
  if (input.label !== undefined) property.label = input.label;
  if (input.mlsNumber !== undefined) property.mlsNumber = input.mlsNumber;
  if (input.showingInstructions !== undefined)
    property.showingInstructions = input.showingInstructions;
  if (input.listingAgent !== undefined) property.listingAgent = input.listingAgent;
  if (input.lockboxCode !== undefined)
    property.lockboxCode = input.lockboxCode ? encryptSecret(input.lockboxCode) : null;
  if (input.gateCode !== undefined)
    property.gateCode = input.gateCode ? encryptSecret(input.gateCode) : null;

  await property.save();

  if (locationChanged && onLocationChanged) {
    await onLocationChanged(agentId, property._id.toString(), property.location);
  }

  return property;
}

export async function archiveProperty(agentId: Types.ObjectId | string, id: string): Promise<void> {
  const property = await getProperty(agentId, id);
  property.archivedAt = new Date();
  await property.save();
}

export async function restoreProperty(
  agentId: Types.ObjectId | string,
  id: string,
): Promise<PropertyDoc> {
  const property = await getProperty(agentId, id);
  property.archivedAt = null;
  await property.save();
  return property;
}

export async function getOwnedMany(
  agentId: Types.ObjectId | string,
  ids: (Types.ObjectId | string)[],
  opts: { allowArchived?: boolean } = {},
): Promise<Map<string, PropertyDoc>> {
  const filter: Record<string, unknown> = { _id: { $in: ids }, agentId };
  if (!opts.allowArchived) filter.archivedAt = null;
  const docs = await Property.find(filter);
  const map = new Map(docs.map((doc) => [doc._id.toString(), doc]));
  for (const id of ids) {
    if (!map.has(id.toString())) throw new AppError('NOT_FOUND', 'Not found');
  }
  return map;
}

export function revealCodes(doc: PropertyDoc): {
  lockboxCode: string | null;
  gateCode: string | null;
} {
  return {
    lockboxCode: doc.lockboxCode ? decryptSecret(doc.lockboxCode) : null,
    gateCode: doc.gateCode ? decryptSecret(doc.gateCode) : null,
  };
}
