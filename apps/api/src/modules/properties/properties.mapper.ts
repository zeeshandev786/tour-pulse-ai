import { toLocationDTO } from '../../lib/location.mapper.js';
import { revealCodes } from './properties.service.js';
import type { PropertyDoc } from './property.model.js';

function toListingAgentDTO(doc: PropertyDoc) {
  if (!doc.listingAgent) return null;
  return {
    name: doc.listingAgent.name ?? null,
    phone: doc.listingAgent.phone ?? null,
    email: doc.listingAgent.email ?? null,
    brokerage: doc.listingAgent.brokerage ?? null,
  };
}

export function toPropertySummaryDTO(doc: PropertyDoc) {
  return {
    id: doc._id.toString(),
    label: doc.label ?? null,
    location: toLocationDTO(doc.location),
    mlsNumber: doc.mlsNumber ?? null,
    hasLockbox: Boolean(doc.lockboxCode),
    hasGate: Boolean(doc.gateCode),
    listingAgent: toListingAgentDTO(doc),
    archived: doc.archivedAt != null,
    updatedAt: doc.updatedAt.toISOString(),
  };
}
export type PropertySummaryDTO = ReturnType<typeof toPropertySummaryDTO>;

export function toPropertyDTO(doc: PropertyDoc) {
  const codes = revealCodes(doc);
  return {
    ...toPropertySummaryDTO(doc),
    lockboxCode: codes.lockboxCode,
    gateCode: codes.gateCode,
    showingInstructions: doc.showingInstructions ?? null,
  };
}
export type PropertyDTO = ReturnType<typeof toPropertyDTO>;
