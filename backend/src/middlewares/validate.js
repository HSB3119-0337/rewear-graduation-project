import { AppError } from "../utils/response.js";

export function validateBody(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(
        new AppError("Dữ liệu không hợp lệ.", 422, "VALIDATION_ERROR", parsed.error.flatten()),
      );
    }
    req.validatedBody = parsed.data;
    next();
  };
}

export function validateQuery(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      return next(
        new AppError("Query không hợp lệ.", 422, "VALIDATION_ERROR", parsed.error.flatten()),
      );
    }
    req.validatedQuery = parsed.data;
    next();
  };
}
