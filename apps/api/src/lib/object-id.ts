const OBJECT_ID_RE = /^[0-9a-f]{24}$/i;

/** Per 04_api.md §1: an id that isn't a 24-hex ObjectId returns 404, never a Mongoose CastError or 400. */
export function isValidObjectId(id: string): boolean {
  return OBJECT_ID_RE.test(id);
}
