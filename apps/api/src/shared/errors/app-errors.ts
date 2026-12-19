import type { ApiErrorCode, FieldError, OrderStatus } from '@sudu/shared';

/**
 * Expected failures are thrown as AppError subclasses. Each subclass carries its own HTTP status
 * and error code, so the single error-handling middleware never needs to change when a new kind
 * of error is added (open/closed), and services stay free of HTTP concerns.
 */
export class AppError extends Error {
  constructor(
    readonly statusCode: number,
    readonly code: ApiErrorCode,
    message: string,
    readonly details?: FieldError[],
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidationError extends AppError {
  constructor(details: FieldError[], message = 'Request validation failed') {
    super(400, 'VALIDATION_ERROR', message, details);
  }
}

export class UnauthenticatedError extends AppError {
  constructor(message = 'Authentication required') {
    super(401, 'UNAUTHENTICATED', message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'You do not have permission to perform this action') {
    super(403, 'FORBIDDEN', message);
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string) {
    super(404, 'NOT_FOUND', `${resource} not found`);
  }
}

export class InvalidStatusTransitionError extends AppError {
  constructor(from: OrderStatus, to: OrderStatus) {
    super(409, 'INVALID_STATUS_TRANSITION', `Cannot change status from ${from} to ${to}`);
  }
}

/**
 * Someone else changed the order between our read and our write. Same 409 code as an invalid
 * transition (the request no longer fits the order's state), with a message that says why.
 */
export class StatusChangedConcurrentlyError extends AppError {
  constructor(currentStatus: OrderStatus) {
    super(
      409,
      'INVALID_STATUS_TRANSITION',
      `This order was changed by someone else and is now ${currentStatus}. Refresh and try again.`,
    );
  }
}
