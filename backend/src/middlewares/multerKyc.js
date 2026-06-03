import multer from "multer";
import { AppError } from "../utils/response.js";

const storage = multer.memoryStorage();

export const uploadKyc = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const okMime = /image\/(jpeg|png|webp)/.test(file.mimetype);
    if (!okMime) return cb(new AppError("Chỉ chấp nhận ảnh JPEG, PNG hoặc WEBP.", 400, "INVALID_FILE"));
    cb(null, true);
  },
});
