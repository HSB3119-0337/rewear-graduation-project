import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { prisma } from "../config/database.js";
import { AppError } from "../utils/response.js";
import { isSupabaseKycStorageEnabled, uploadKycImage } from "./supabaseStorage.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function extFromMime(mimeType) {
  if (mimeType === "image/jpeg") return ".jpg";
  if (mimeType === "image/png") return ".png";
  if (mimeType === "image/webp") return ".webp";
  return ".bin";
}

async function saveKycLocalDisk(userId, front, back) {
  const uploadDir = path.join(__dirname, "../../uploads/kyc");
  await fs.mkdir(uploadDir, { recursive: true });
  const base = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const frontName = `${base}-front${extFromMime(front.mimetype)}`;
  const backName = `${base}-back${extFromMime(back.mimetype)}`;
  await fs.writeFile(path.join(uploadDir, frontName), front.buffer);
  await fs.writeFile(path.join(uploadDir, backName), back.buffer);
  return {
    frontImageUrl: `/uploads/kyc/${frontName}`,
    backImageUrl: `/uploads/kyc/${backName}`,
  };
}

export async function saveKycUpload(userId, files) {
  const front = files?.front?.[0];
  const back = files?.back?.[0];
  if (!front || !back) {
    throw new AppError("Cần upload đủ ảnh mặt trước và mặt sau.", 400, "MISSING_FILES");
  }
  if (!front.buffer || !back.buffer) {
    throw new AppError("File upload không hợp lệ.", 400, "INVALID_UPLOAD");
  }

  let frontImageUrl;
  let backImageUrl;

  if (isSupabaseKycStorageEnabled()) {
    frontImageUrl = await uploadKycImage(front.buffer, front.mimetype, userId, "front");
    backImageUrl = await uploadKycImage(back.buffer, back.mimetype, userId, "back");
  } else {
    const urls = await saveKycLocalDisk(userId, front, back);
    frontImageUrl = urls.frontImageUrl;
    backImageUrl = urls.backImageUrl;
  }

  const doc = await prisma.kycDocument.create({
    data: {
      userId,
      frontImageUrl,
      backImageUrl,
      status: "PENDING",
    },
  });

  await prisma.user.update({
    where: { id: userId },
    data: { kycStatus: "PENDING" },
  });

  return doc;
}

export async function kycStatus(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { kycStatus: true },
  });
  const latest = await prisma.kycDocument.findFirst({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
  return { kycStatus: user?.kycStatus, latestDocument: latest };
}

export async function adminListKyc() {
  return prisma.kycDocument.findMany({
    include: {
      user: { select: { id: true, fullName: true, email: true, phone: true, kycStatus: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function adminApproveKyc(userId, adminId) {
  const latest = await prisma.kycDocument.findFirst({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
  if (!latest) throw new AppError("Người dùng chưa nộp KYC.", 404, "NO_KYC");

  await prisma.$transaction([
    prisma.kycDocument.update({
      where: { id: latest.id },
      data: { status: "APPROVED", reviewedBy: adminId, reviewedAt: new Date() },
    }),
    prisma.user.update({
      where: { id: userId },
      data: { kycStatus: "APPROVED" },
    }),
  ]);

  return { ok: true };
}

export async function adminRejectKyc(userId, adminId) {
  const latest = await prisma.kycDocument.findFirst({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
  if (!latest) throw new AppError("Người dùng chưa nộp KYC.", 404, "NO_KYC");

  await prisma.$transaction([
    prisma.kycDocument.update({
      where: { id: latest.id },
      data: { status: "REJECTED", reviewedBy: adminId, reviewedAt: new Date() },
    }),
    prisma.user.update({
      where: { id: userId },
      data: { kycStatus: "REJECTED" },
    }),
  ]);

  return { ok: true };
}
