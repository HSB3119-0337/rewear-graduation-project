import { prisma } from "../config/database.js";
import { hashPassword, comparePassword } from "../utils/bcrypt.js";
import { signToken } from "../utils/jwt.js";
import { AppError } from "../utils/response.js";
import { toPublicUser } from "../utils/user.js";

export async function register(body) {
  const exists = await prisma.user.findUnique({ where: { email: body.email } });
  if (exists) throw new AppError("Email đã được đăng ký.", 409, "EMAIL_EXISTS");

  const passwordHash = await hashPassword(body.password);
  const user = await prisma.user.create({
    data: {
      fullName: body.fullName,
      email: body.email,
      phone: body.phone,
      passwordHash,
      role: "USER",
      kycStatus: "NOT_SUBMITTED",
    },
  });

  const token = signToken({ userId: user.id, role: user.role });
  return { token, user: toPublicUser(user) };
}

export async function login(body) {
  const user = await prisma.user.findUnique({ where: { email: body.email } });
  if (!user) throw new AppError("Sai email hoặc mật khẩu.", 401, "INVALID_CREDENTIALS");

  const ok = await comparePassword(body.password, user.passwordHash);
  if (!ok) throw new AppError("Sai email hoặc mật khẩu.", 401, "INVALID_CREDENTIALS");

  const token = signToken({ userId: user.id, role: user.role });
  return { token, user: toPublicUser(user) };
}

export async function getMe(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { subscriptionPlan: true },
  });
  if (!user) throw new AppError("Không tìm thấy người dùng.", 404, "NOT_FOUND");
  const { passwordHash: _, ...rest } = user;
  return rest;
}
