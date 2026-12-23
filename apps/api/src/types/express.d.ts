import 'express';

declare module 'express-serve-static-core' {
  interface Request {
    validatedQuery?: unknown;
    user?: { id: string; tz: string };
  }
}
