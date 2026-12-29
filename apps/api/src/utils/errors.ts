export class ApiError extends Error {
  statusCode: number;
  code: string;
  details?: unknown;

  constructor(statusCode: number, code: string, message: string, details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function badRequest(message: string, details?: unknown) {
  return new ApiError(400, "bad_request", message, details);
}

export function unauthorized(message = "Unauthorized") {
  return new ApiError(401, "unauthorized", message);
}

export function forbidden(message = "Forbidden") {
  return new ApiError(403, "forbidden", message);
}

export function notFound(message = "Not found") {
  return new ApiError(404, "not_found", message);
}

export function conflict(message: string) {
  return new ApiError(409, "conflict", message);
}
