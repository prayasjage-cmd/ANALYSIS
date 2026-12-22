import type { NextFunction, Request, Response } from 'express';
import type { ApiErrorResponse } from '@bgmi/shared';
import { ZodError } from 'zod';
import { isAppError } from '../utils/errors.js';

function buildErrorBody(
  code: string,
  message: string,
  requestId?: string,
  details?: unknown,
): ApiErrorResponse {
  const error: ApiErrorResponse['error'] =
    details !== undefined ? { code, message, details } : { code, message };

  const body: ApiErrorResponse = {
    error,
    timestamp: new Date().toISOString(),
  };

  if (requestId !== undefined) {
    body.requestId = requestId;
  }

  return body;
}

export function notFoundHandler(req: Request, res: Response): void {
  res
    .status(404)
    .json(
      buildErrorBody(
        'NOT_FOUND',
        `Route not found: ${req.method} ${req.path}`,
        req.requestId,
      ),
    );
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (res.headersSent) {
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json(
      buildErrorBody(
        'VALIDATION_ERROR',
        'Request validation failed.',
        req.requestId,
        err.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      ),
    );
    return;
  }

  if (isAppError(err)) {
    res
      .status(err.statusCode)
      .json(buildErrorBody(err.code, err.message, req.requestId, err.details));
    return;
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error(`[${new Date().toISOString()}] Unhandled error (${req.requestId ?? 'n/a'}):`, err);
  }

  res
    .status(500)
    .json(
      buildErrorBody(
        'INTERNAL_SERVER_ERROR',
        'An unexpected internal server error occurred.',
        req.requestId,
      ),
    );
}
