import { prisma } from "../config/database.js";
import { AppError } from "../utils/response.js";
import { toPublicUser } from "../utils/user.js";
import { omitUndefined } from "../utils/object.js";

export async function updateProfile(userId, body) {
  const existing = await prisma.user.findUnique({ where: { id: userId } });
  if (!existing) throw new AppError("Không tìm thấy người dùng.", 404, "NOT_FOUND");

  const data = omitUndefined({ fullName: body.fullName, phone: body.phone });
  if (Object.keys(data).length === 0) {
    return toPublicUser(existing);
  }
  const user = await prisma.user.update({
    where: { id: userId },
    data,
  });
  return toPublicUser(user);
}

export async function getProfile(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { subscriptionPlan: true },
  });
  if (!user) throw new AppError("Không tìm thấy người dùng.", 404, "NOT_FOUND");
  const { passwordHash: _, ...rest } = user;
  return rest;
}

export async function getSubscriptionForUser(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { subscriptionPlan: true },
  });
  if (!user) throw new AppError("Không tìm thấy người dùng.", 404, "NOT_FOUND");
  return { plan: user.subscriptionPlan, subscriptionPlanId: user.subscriptionPlanId };
}
