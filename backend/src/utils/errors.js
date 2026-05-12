export class AppError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function notFound(msg = 'Not found') {
  return new AppError(msg, 404);
}

export function forbidden(msg = 'Forbidden') {
  return new AppError(msg, 403);
}

export function unauthorized(msg = 'Unauthorized') {
  return new AppError(msg, 401);
}
