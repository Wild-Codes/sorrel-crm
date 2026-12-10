import type { ErrorRequestHandler, RequestHandler } from 'express';

type ErrorCode = 'validation_error' | 'not_found' | 'internal_error';

export class HttpError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly details?: unknown;

  constructor(status: number, code: ErrorCode, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function validationError(message: string, details?: unknown): HttpError {
  return new HttpError(400, 'validation_error', message, details);
}

export function notFound(message: string): HttpError {
  return new HttpError(404, 'not_found', message);
}

export const unknownRoute: RequestHandler = (req) => {
  throw notFound(`No route for ${req.method} ${req.path}`);
};

function toHttpError(error: unknown): HttpError {
  if (error instanceof HttpError) return error;
  // Express reports client mistakes such as malformed JSON as errors with a 4xx status.
  const status = error instanceof Error && 'status' in error ? error.status : undefined;
  if (error instanceof Error && typeof status === 'number' && status >= 400 && status < 500) {
    return validationError(error.message);
  }
  return new HttpError(500, 'internal_error', 'Something went wrong');
}

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  const { status, code, message, details } = toHttpError(error);
  if (status === 500) console.error(error);
  res.status(status).json({ error: { code, message, details } });
};
