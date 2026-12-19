import type { ApiErrorCode } from '@sudu/shared';
import type { Response } from 'supertest';

/** Every error the API returns has the same shape: one assertion keeps all tests honest about it. */
export function expectApiError(res: Response, status: number, code: ApiErrorCode): void {
  expect(res.status).toBe(status);
  expect(res.body).toEqual({
    error: expect.objectContaining({ code, message: expect.any(String) }),
  });
}

/** The fields named in a validation error's details, in order. */
export const errorFields = (res: Response): string[] =>
  (res.body.error.details ?? []).map((detail: { field: string }) => detail.field);
