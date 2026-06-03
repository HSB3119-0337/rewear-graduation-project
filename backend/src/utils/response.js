export function ok(data, meta) {
  return { success: true, data, ...(meta ? { meta } : {}) };
}

export class AppError extends Error {
  constructor(message, statusCode = 400, code = "ERROR", details) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}
