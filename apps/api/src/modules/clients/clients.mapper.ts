import type { ClientDoc } from './client.model.js';

export function toClientDTO(doc: ClientDoc) {
  return {
    id: doc._id.toString(),
    fullName: doc.fullName,
    phone: doc.phone ?? null,
    email: doc.email ?? null,
    notes: doc.notes ?? null,
    archived: doc.archivedAt != null,
  };
}
export type ClientDTO = ReturnType<typeof toClientDTO>;
