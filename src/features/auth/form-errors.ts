import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { toast } from 'sonner';
import { ApiError } from '@/services/api/client';

/** Shows the server's message beside its field. Anything without a field on this form becomes a toast. */
export function showServerErrors<T extends FieldValues>(err: Error, fields: Path<T>[], setError: UseFormSetError<T>) {
  const found = fields.filter((name) => err instanceof ApiError && err.fields?.[name]);
  found.forEach((name) => setError(name, { message: (err as ApiError).fields![name] }));
  if (!found.length) toast.error(err.message);
}
