import { prisma } from "../config/database.js";
import { AppError } from "../utils/response.js";

export async function listPlans() {
  return prisma.subscriptionPlan.findMany({ orderBy: { monthlyPrice: "asc" } });
}

export async function subscribe(userId, planId) {
  const plan = await prisma.subscriptionPlan.findUnique({ where: { id: planId } });
  if (!plan) throw new AppError("Gói không tồn tại.", 404, "PLAN_NOT_FOUND");

  const user = await prisma.user.update({
    where: { id: userId },
    data: { subscriptionPlanId: plan.id },
    include: { subscriptionPlan: true },
  });
  const { passwordHash: _, ...rest } = user;
  return rest;
}

export async function cancelSubscription(userId) {
  const user = await prisma.user.update({
    where: { id: userId },
    data: { subscriptionPlanId: null },
    include: { subscriptionPlan: true },
  });
  const { passwordHash: _, ...rest } = user;
  return rest;
}
