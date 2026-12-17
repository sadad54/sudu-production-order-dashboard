import type { ApiErrorBody } from '@sudu/shared';
import type { ErrorRequestHandler } from 'express';
import { AppError, ValidationError } from '../errors/app-errors';

/** Error types raised by express.json() (body-parser) for bad request bodies. */
const BODY_PARSER_MESSAGES: Record<string, string> = {
  'entity.parse.failed': 'Request body is not valid JSON',
  'entity.too.large': 'Request body is too large',
};

function bodyParserMessage(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null || !('type' in error)) return undefined;
  return BODY_PARSER_MESSAGES[String(error.type)];
}

function toResponseBody(error: AppError): ApiErrorBody {
  return {
    error: {
      code: error.code,
      message: error.message,
      ...(error.details && { details: error.details }),
    },
  };
}

/**
 * The single place where errors become HTTP responses, so every error has the same JSON shape.
 * Expected errors (AppError) are returned as-is; anything else is logged on the server and
 * answered with a generic 500 that reveals no stack trace, SQL or file path.
 */
export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const parserMessage = bodyParserMessage(error);
  const known =
    error instanceof AppError
      ? error
      : parserMessage && new ValidationError([{ field: 'body', message: parserMessage }]);

  if (known) {
    res.status(known.statusCode).json(toResponseBody(known));
    return;
  }

  console.error('Unhandled error:', error);
  const body: ApiErrorBody = { error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } };
  res.status(500).json(body);
};
