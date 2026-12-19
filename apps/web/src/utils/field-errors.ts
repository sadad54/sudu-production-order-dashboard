import type { FieldError } from '@sudu/shared';

/** Field name → first message for it: what a form needs to show one error per input. */
export type FieldErrorMap = Record<string, string>;

/** Accepts both zod issues (path array) and API error details (field string). */
export function toFieldErrorMap(
  problems: ReadonlyArray<FieldError | { path: readonly PropertyKey[]; message: string }>,
): FieldErrorMap {
  const map: FieldErrorMap = {};
  for (const problem of problems) {
    const field = 'field' in problem ? problem.field : problem.path.map(String).join('.');
    map[field] ??= problem.message;
  }
  return map;
}
