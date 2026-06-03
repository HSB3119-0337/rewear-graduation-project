import multer from "multer";

export function errorHandler(err, _req, res, _next) {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({
      success: false,
      error: { code: "UPLOAD_ERROR", message: err.message },
    });
  }
  const status = err.statusCode || 500;
  const code = err.code || "INTERNAL_ERROR";
  const message = err.message || "Đã xảy ra lỗi.";
  const body = { success: false, error: { code, message } };
  if (err.details) body.error.details = err.details;
  if (process.env.NODE_ENV === "development" && err.stack) {
    body.error.stack = err.stack;
  }
  res.status(status).json(body);
}

export function notFoundHandler(_req, res) {
  res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Không tìm thấy tài nguyên." } });
}
