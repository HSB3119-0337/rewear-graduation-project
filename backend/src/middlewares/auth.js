import { verifyToken } from "../utils/jwt.js";
import { AppError } from "../utils/response.js";
import { prisma } from "../config/database.js";

export async function requireAuth(req, _res, next) {
  try {
    const header = req.headers.authorization || "";
    const [type, token] = header.split(" ");
    if (type !== "Bearer" || !token) {
      throw new AppError("Chưa đăng nhập.", 401, "UNAUTHORIZED");
    }
    const decoded = verifyToken(token);
    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
    if (!user) throw new AppError("Người dùng không tồn tại.", 401, "UNAUTHORIZED");
    req.user = user;
    next();
  } catch (e) {
    if (e instanceof AppError) return next(e);
    return next(new AppError("Token không hợp lệ.", 401, "INVALID_TOKEN"));
  }
}

export function requireAdmin(req, _res, next) {
  if (!req.user || req.user.role !== "ADMIN") {
    return next(new AppError("Không có quyền truy cập.", 403, "FORBIDDEN"));
  }
  next();
}
