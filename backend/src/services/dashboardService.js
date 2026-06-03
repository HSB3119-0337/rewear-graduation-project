import { prisma } from "../config/database.js";
import { availableSwapCount } from "./swapService.js";
import { isActiveRentalStatus } from "./orderService.js";

export async function dashboardForUser(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { subscriptionPlan: true },
  });

  if (!user) return null;

  const { passwordHash: _, ...publicUser } = user;

  const orders = await prisma.order.findMany({
    where: { userId },
    include: { product: true, station: true },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  const currentRentals = orders.filter((o) => isActiveRentalStatus(o.status));
  const recentOrders = orders.slice(0, 8);
  const swapsLeft = await availableSwapCount(userId);

  return {
    user: publicUser,
    currentRentals,
    recentOrders,
    subscription: user.subscriptionPlan,
    availableSwaps: swapsLeft,
    kycStatus: user.kycStatus,
  };
}
