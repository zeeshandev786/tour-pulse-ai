import type { Request } from 'express';
import type { ParamsDictionary } from 'express-serve-static-core';

/** A Request typed by its (already zod-validated) body only — params/query stay loosely typed. */
export type TypedRequest<Body> = Request<ParamsDictionary, unknown, Body>;

/** Express types a route param as `string | string[]` (routes can repeat a name); ours never do. */
export function param(req: Request, name: string): string {
  const value = req.params[name];
  return Array.isArray(value) ? value[0]! : value!;
}
