import { prisma } from "../config/database.js";
import { AppError } from "../utils/response.js";

const ACTIVE_RENTAL = ["CONFIRMED", "RENTED", "RETURN_REQUESTED"];

function defaultReturn(start) {
  const d = new Date(start);
  d.setDate(d.getDate() + 7);
  return d;
}

export async function createOrder(userId, body) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError("Không tìm thấy người dùng.", 404, "NOT_FOUND");

  if (body.rentalType === "SUBSCRIPTION" && !user.subscriptionPlanId) {
    throw new AppError("Cần đăng ký gói thuê bao để thuê theo SUBSCRIPTION.", 400, "NO_SUBSCRIPTION");
  }

  return prisma.$transaction(async (tx) => {
    const product = await tx.product.findUnique({ where: { id: body.productId } });
    if (!product || product.status !== "AVAILABLE") {
      throw new AppError("Sản phẩm không khả dụng.", 400, "PRODUCT_NOT_AVAILABLE");
    }

    const station = await tx.station.findUnique({ where: { id: body.stationId } });
    if (!station || station.status !== "ACTIVE") {
      throw new AppError("Station không hợp lệ.", 400, "INVALID_STATION");
    }

    const startDate = body.startDate || new Date();
    const expectedReturnDate = body.expectedReturnDate || defaultReturn(startDate);

    const order = await tx.order.create({
      data: {
        userId,
        productId: product.id,
        stationId: station.id,
        rentalType: body.rentalType,
        startDate,
        expectedReturnDate,
        status: "RENTED",
        paymentStatus: "MOCK_PAID",
      },
    });

    await tx.product.update({
      where: { id: product.id },
      data: { status: "RENTED" },
    });

    return order;
  });
}

export async function listMyOrders(userId) {
  return prisma.order.findMany({
    where: { userId },
    include: { product: true, station: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function getOrder(userId, orderId, role) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { product: true, station: true, user: true },
  });
  if (!order) throw new AppError("Không tìm thấy đơn.", 404, "NOT_FOUND");
  if (role !== "ADMIN" && order.userId !== userId) {
    throw new AppError("Không có quyền xem đơn này.", 403, "FORBIDDEN");
  }
  const { user, ...rest } = order;
  const safeUser = user ? { id: user.id, fullName: user.fullName, email: user.email } : null;
  return { ...rest, user: safeUser };
}

async function releaseProductForOrder(tx, order, newStatus) {
  if (newStatus === "RETURNED" || newStatus === "CANCELLED") {
    await tx.product.update({
      where: { id: order.productId },
      data: { status: "AVAILABLE" },
    });
  }
}

export async function adminUpdateOrderStatus(orderId, status) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId } });
    if (!order) throw new AppError("Không tìm thấy đơn.", 404, "NOT_FOUND");

    const updateData = { status };
    if (status === "RETURNED") {
      updateData.actualReturnDate = new Date();
    }

    const updated = await tx.order.update({ where: { id: orderId }, data: updateData });
    await releaseProductForOrder(tx, order, status);
    return updated;
  });
}

export function isActiveRentalStatus(status) {
  return ACTIVE_RENTAL.includes(status);
}
