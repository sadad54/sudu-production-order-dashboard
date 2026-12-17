import express, { type RequestHandler } from 'express';
import request from 'supertest';
import { createOrderBodySchema } from '@sudu/shared';
import {
  AppError,
  ForbiddenError,
  InvalidStatusTransitionError,
  NotFoundError,
  UnauthenticatedError,
  ValidationError,
} from '../../src/shared/errors/app-errors';
import { errorHandler } from '../../src/shared/http/error-handler';
import { parseOrThrow } from '../../src/shared/http/parse-or-throw';

/** A throwaway app with one route that runs `handler`, followed by the real error handler. */
function appThatRuns(handler: RequestHandler) {
  const app = express();
  app.get('/boom', handler);
  app.use(errorHandler);
  return app;
}

describe('typed errors', () => {
  it.each([
    [new ValidationError([{ field: 'quantity', message: 'bad' }]), 400, 'VALIDATION_ERROR'],
    [new UnauthenticatedError(), 401, 'UNAUTHENTICATED'],
    [new ForbiddenError(), 403, 'FORBIDDEN'],
    [new NotFoundError('Order'), 404, 'NOT_FOUND'],
    [new InvalidStatusTransitionError('Completed', 'Pending'), 409, 'INVALID_STATUS_TRANSITION'],
  ] as const)('%s carries status %i and code %s', (error, statusCode, code) => {
    expect(error).toBeInstanceOf(AppError);
    expect(error).toBeInstanceOf(Error);
    expect(error.statusCode).toBe(statusCode);
    expect(error.code).toBe(code);
  });

  it('builds readable messages', () => {
    expect(new NotFoundError('Order').message).toBe('Order not found');
    expect(new InvalidStatusTransitionError('Completed', 'Pending').message).toBe(
      'Cannot change status from Completed to Pending',
    );
  });
});

describe('parseOrThrow', () => {
  it('returns the parsed value when valid', () => {
    expect(
      parseOrThrow(createOrderBodySchema, {
        productName: ' Pump ',
        quantity: 5,
        dueDate: '2027-01-01',
      }),
    ).toEqual({ productName: 'Pump', quantity: 5, dueDate: '2027-01-01' });
  });

  it('turns schema failures into a ValidationError with one detail per problem', () => {
    const attempt = () =>
      parseOrThrow(createOrderBodySchema, { productName: '', quantity: 0, dueDate: 'x' });
    expect(attempt).toThrow(ValidationError);
    try {
      attempt();
    } catch (error) {
      expect((error as ValidationError).details?.map((d) => d.field)).toEqual([
        'productName',
        'quantity',
        'dueDate',
      ]);
    }
  });

  it('reports unknown fields against "body"', () => {
    try {
      parseOrThrow(createOrderBodySchema, {
        productName: 'Pump',
        quantity: 5,
        dueDate: '2027-01-01',
        status: 'Completed',
      });
      throw new Error('expected a ValidationError');
    } catch (error) {
      expect((error as ValidationError).details?.[0]?.field).toBe('body');
    }
  });
});

describe('errorHandler', () => {
  it('serialises an AppError with its status, code, message and details', async () => {
    const app = appThatRuns(() => {
      throw new ValidationError([{ field: 'quantity', message: 'Enter a whole number' }]);
    });
    const res = await request(app).get('/boom');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed',
        details: [{ field: 'quantity', message: 'Enter a whole number' }],
      },
    });
  });

  it('omits details when an error has none', async () => {
    const res = await request(
      appThatRuns(() => {
        throw new InvalidStatusTransitionError('Completed', 'Pending');
      }),
    ).get('/boom');
    expect(res.status).toBe(409);
    expect(res.body).toEqual({
      error: {
        code: 'INVALID_STATUS_TRANSITION',
        message: 'Cannot change status from Completed to Pending',
      },
    });
  });

  it('handles errors from async handlers (Express 5 forwards rejected promises)', async () => {
    const res = await request(
      appThatRuns(async () => {
        throw new NotFoundError('Order');
      }),
    ).get('/boom');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('hides unexpected errors behind a generic 500 and logs them server-side', async () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const res = await request(
      appThatRuns(() => {
        throw new Error('db exploded at /var/data/orders.db');
      }),
    ).get('/boom');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' },
    });
    expect(JSON.stringify(res.body)).not.toContain('exploded');
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });
});
