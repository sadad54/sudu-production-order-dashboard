import { z } from 'zod';
import { PASSWORD_MAX_LENGTH, USERNAME_MAX_LENGTH } from '../orders/limits';
import { VALIDATION_MESSAGES as MSG } from '../validation/messages';

/** manager: full access. viewer: read-only (the API answers 403 to any change). */
export const ROLES = ['manager', 'viewer'] as const;
export type Role = (typeof ROLES)[number];

export const loginBodySchema = z.strictObject({
  username: z
    .string({ error: MSG.usernameRequired })
    .trim()
    .min(1, { error: MSG.usernameRequired })
    .max(USERNAME_MAX_LENGTH),
  // Not trimmed: leading or trailing spaces can be a deliberate part of a password.
  password: z
    .string({ error: MSG.passwordRequired })
    .min(1, { error: MSG.passwordRequired })
    .max(PASSWORD_MAX_LENGTH),
});
export type LoginInput = z.infer<typeof loginBodySchema>;
