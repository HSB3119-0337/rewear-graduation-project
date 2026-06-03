import { prisma } from "../config/database.js";
import { AppError } from "../utils/response.js";

export async function listHygiene(productId) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw new AppError("Không tìm thấy sản phẩm.", 404, "NOT_FOUND");

  const logs = await prisma.hygieneLog.findMany({
    where: { productId },
    orderBy: { checkedDate: "desc" },
  });

  return {
    productId: product.id,
    hygieneStatus: product.hygieneStatus,
    lastHygieneCheck: product.lastHygieneCheck,
    logs,
  };
}

export async function adminAddHygiene(productId, body, adminId) {
  return prisma.$transaction(async (tx) => {
    const product = await tx.product.findUnique({ where: { id: productId } });
    if (!product) throw new AppError("Không tìm thấy sản phẩm.", 404, "NOT_FOUND");

    const checkedDate = body.checkedDate || new Date();

    const log = await tx.hygieneLog.create({
      data: {
        productId,
        checkedDate,
        status: body.status,
        note: body.note,
        createdBy: adminId || null,
      },
    });

    await tx.product.update({
      where: { id: productId },
      data: {
        hygieneStatus: body.status,
        lastHygieneCheck: checkedDate,
      },
    });

    return log;
  });
}
