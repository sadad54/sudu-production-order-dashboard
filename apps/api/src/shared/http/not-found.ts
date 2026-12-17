import type { ApiErrorBody } from '@sudu/shared';
import type { RequestHandler } from 'express';

/** Catch-all for unknown routes, so clients always get the standard JSON error shape. */
export const notFoundHandler: RequestHandler = (req, res) => {
  const body: ApiErrorBody = {
    error: { code: 'NOT_FOUND', message: `No route for ${req.method} ${req.path}` },
  };
  res.status(404).json(body);
};
