import type { UseFormSetError, FieldValues, Path } from 'react-hook-form';
import { ApiError } from '../api/client.js';

/** Maps a VALIDATION_ERROR's details.issues (from zod on the server) onto react-hook-form fields. */
export function applyServerErrors<T extends FieldValues>(err: unknown, setError: UseFormSetError<T>): string | null {
  if (!(err instanceof ApiError)) return 'Something went wrong.';

  const issues = (err.details as { issues?: { path: string; message: string }[] } | undefined)?.issues;
  if (err.code === 'VALIDATION_ERROR' && issues?.length) {
    for (const issue of issues) {
      setError(issue.path as Path<T>, { type: 'server', message: issue.message });
    }
    return null;
  }
  return err.message;
}
