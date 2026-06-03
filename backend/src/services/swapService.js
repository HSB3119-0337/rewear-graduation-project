import { prisma } from "../config/database.js";
import { AppError } from "../utils/response.js";

function startOfMonth(d) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

export async function swapsUsedThisMonth(userId) {
  const from = startOfMonth(new Date());
  return prisma.swap.count({
    where: {
      userId,
      createdAt: { gte: from },
      status: { in: ["APPROVED", "IN_PROGRESS", "COMPLETED"] },
    },
  });
}

export async function createSwap(userId, body) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user?.subscriptionPlanId) {
    throw new AppError("Chỉ tài khoản có gói thuê bao mới được đổi đồ.", 400, "SUBSCRIPTION_REQUIRED");
  }

  const oldOrder = await prisma.order.findFirst({
    where: { id: body.oldOrderId, userId },
  });
  if (!oldOrder) throw new AppError("Đơn cũ không hợp lệ.", 400, "INVALID_OLD_ORDER");

  if (!["RENTED", "CONFIRMED"].includes(oldOrder.status)) {
    throw new AppError("Đơn cũ không ở trạng thái cho phép đổi.", 400, "OLD_ORDER_INVALID_STATUS");
  }

  const newProduct = await prisma.product.findUnique({ where: { id: body.newProductId } });
  if (!newProduct || newProduct.status !== "AVAILABLE") {
    throw new AppError("Sản phẩm mới không khả dụng.", 400, "NEW_PRODUCT_NOT_AVAILABLE");
  }

  const station = await prisma.station.findUnique({ where: { id: body.stationId } });
  if (!station || station.status !== "ACTIVE") {
    throw new AppError("Station không hợp lệ.", 400, "INVALID_STATION");
  }

  return prisma.swap.create({
    data: {
      userId,
      oldOrderId: oldOrder.id,
      newProductId: newProduct.id,
      stationId: station.id,
      status: "PENDING",
    },
  });
}

export async function listMySwaps(userId) {
  return prisma.swap.findMany({
    where: { userId },
    include: { oldOrder: true, newProduct: true, station: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function adminListSwaps() {
  return prisma.swap.findMany({
    include: {
      user: { select: { id: true, fullName: true, email: true } },
      oldOrder: true,
      newProduct: true,
      station: true,
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function adminUpdateSwapStatus(swapId, status) {
  return prisma.$transaction(async (tx) => {
    const swap = await tx.swap.findUnique({
      where: { id: swapId },
      include: { oldOrder: true, newProduct: true },
    });
    if (!swap) throw new AppError("Không tìm thấy yêu cầu đổi đồ.", 404, "NOT_FOUND");

    if (status === "IN_PROGRESS") {
      if (swap.status !== "APPROVED") {
        throw new AppError("Chỉ có thể chuyển IN_PROGRESS khi swap đã APPROVED.", 400, "INVALID_SWAP_STATE");
      }
      return tx.swap.update({ where: { id: swapId }, data: { status: "IN_PROGRESS" } });
    }

    if (status === "APPROVED") {
      if (swap.status !== "PENDING") {
        throw new AppError("Chỉ có thể duyệt khi swap đang PENDING.", 400, "INVALID_SWAP_STATE");
      }
      const oldOrder = swap.oldOrder;
      const newProduct = swap.newProduct;

      await tx.order.update({
        where: { id: oldOrder.id },
        data: { status: "RETURNED", actualReturnDate: new Date() },
      });
      await tx.product.update({
        where: { id: oldOrder.productId },
        data: { status: "AVAILABLE" },
      });

      await tx.order.create({
        data: {
          userId: swap.userId,
          productId: newProduct.id,
          stationId: swap.stationId,
          rentalType: "SUBSCRIPTION",
          startDate: new Date(),
          expectedReturnDate: new Date(Date.now() + 7 * 86400000),
          status: "RENTED",
          paymentStatus: "MOCK_PAID",
        },
      });

      await tx.product.update({
        where: { id: newProduct.id },
        data: { status: "RENTED" },
      });

      return tx.swap.update({
        where: { id: swapId },
        data: { status: "APPROVED" },
      });
    }

    if (status === "REJECTED" || status === "CANCELLED") {
      return tx.swap.update({ where: { id: swapId }, data: { status } });
    }

    if (status === "COMPLETED") {
      return tx.swap.update({ where: { id: swapId }, data: { status: "COMPLETED" } });
    }

    return tx.swap.update({ where: { id: swapId }, data: { status } });
  });
}

export async function availableSwapCount(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { subscriptionPlan: true },
  });
  if (!user?.subscriptionPlan) return 0;
  const used = await swapsUsedThisMonth(userId);
  return Math.max(0, user.subscriptionPlan.swapLimit - used);
}
