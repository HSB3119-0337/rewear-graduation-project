import { z } from "zod";

export const registerSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(8),
  password: z.string().min(6),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const updateMeSchema = z
  .object({
    fullName: z.string().min(2).optional(),
    phone: z.string().min(8).optional(),
  })
  .refine((d) => Boolean(d.fullName || d.phone), { message: "Cần gửi ít nhất fullName hoặc phone." });

const boolQuery = z.preprocess((v) => {
  if (v === "true" || v === true) return true;
  if (v === "false" || v === false) return false;
  return undefined;
}, z.boolean().optional());

export const productListQuerySchema = z.object({
  occasion: z.string().optional(),
  weather: z.string().optional(),
  brand: z.string().optional(),
  size: z.string().optional(),
  category: z.string().optional(),
  styleKey: z.enum(["PRO_OFFICE", "PRO_EVENT", "GO_TRENDY", "LOCAL_VIBE"]).optional(),
  available: boolQuery,
});

export const recommendSizeSchema = z.object({
  productId: z.coerce.number().int().positive(),
  height: z.coerce.number(),
  weight: z.coerce.number(),
  waist: z.coerce.number(),
});

export const subscribeSchema = z.object({
  planId: z.coerce.number().int().positive(),
});

export const orderCreateSchema = z.object({
  productId: z.coerce.number().int().positive(),
  stationId: z.coerce.number().int().positive(),
  rentalType: z.enum(["ON_DEMAND", "SUBSCRIPTION"]),
  startDate: z.coerce.date().optional(),
  expectedReturnDate: z.coerce.date().optional(),
});

export const orderStatusSchema = z.object({
  status: z.enum([
    "PENDING",
    "CONFIRMED",
    "RENTED",
    "RETURN_REQUESTED",
    "RETURNED",
    "CANCELLED",
  ]),
});

export const swapCreateSchema = z.object({
  oldOrderId: z.coerce.number().int().positive(),
  newProductId: z.coerce.number().int().positive(),
  stationId: z.coerce.number().int().positive(),
});

export const swapStatusSchema = z.object({
  status: z.enum(["PENDING", "APPROVED", "IN_PROGRESS", "COMPLETED", "REJECTED", "CANCELLED"]),
});

export const productAdminSchema = z.object({
  name: z.string().min(1),
  brand: z.string().min(1),
  category: z.string().min(1),
  size: z.string().min(1),
  material: z.string().min(1),
  conditionPercent: z.coerce.number().int().min(0).max(100),
  status: z.enum(["AVAILABLE", "RENTED", "CLEANING", "UNAVAILABLE"]).optional(),
  hygieneStatus: z.enum(["CLEANED", "PENDING_CLEANING", "FAILED"]).optional(),
  imageUrl: z.string().min(1),
  description: z.string().optional(),
});

export const productAdminUpdateSchema = productAdminSchema
  .partial()
  .refine((d) => Object.keys(d).length > 0, { message: "Cần ít nhất một trường để cập nhật." });

export const stationAdminSchema = z.object({
  name: z.string().min(1),
  district: z.string().min(1),
  address: z.string().min(1),
  latitude: z.coerce.number(),
  longitude: z.coerce.number(),
  freeDelivery: z.coerce.boolean().optional(),
  status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
});

export const stationAdminUpdateSchema = stationAdminSchema
  .partial()
  .refine((d) => Object.keys(d).length > 0, { message: "Cần ít nhất một trường để cập nhật." });

export const hygieneLogSchema = z.object({
  status: z.enum(["CLEANED", "PENDING_CLEANING", "FAILED"]),
  checkedDate: z.coerce.date().optional(),
  note: z.string().optional(),
});

export const kycRejectSchema = z.object({
  reason: z.string().optional(),
});
