import type { FieldError } from '@sudu/shared';
import type { ZodType } from 'zod';
import { ValidationError } from '../errors/app-errors';

/** Field name used when a problem concerns the request as a whole (e.g. an unknown field). */
const WHOLE_REQUEST_FIELD = 'body';

/**
 * Validates untrusted input against a shared schema. Returns the parsed (and typed) value, or
 * throws a ValidationError listing every problem, which the error handler turns into a 400.
 */
export function parseOrThrow<T>(schema: ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (result.success) return result.data;

  const details: FieldError[] = result.error.issues.map((issue) => ({
    field: issue.path.join('.') || WHOLE_REQUEST_FIELD,
    message: issue.message,
  }));
  throw new ValidationError(details);
}
