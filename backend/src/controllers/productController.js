import { ok, AppError } from "../utils/response.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as productService from "../services/productService.js";

export const list = asyncHandler(async (req, res) => {
  const rows = await productService.listProducts(req.validatedQuery ?? req.query);
  res.json(ok(rows));
});

export const getOne = asyncHandler(async (req, res) => {
  const p = await productService.getProduct(Number(req.params.id));
  if (!p) throw new AppError("Không tìm thấy.", 404, "NOT_FOUND");
  res.json(ok(p));
});

export const adminCreate = asyncHandler(async (req, res) => {
  const p = await productService.adminCreateProduct(req.validatedBody ?? req.body);
  res.status(201).json(ok(p));
});

export const adminUpdate = asyncHandler(async (req, res) => {
  const p = await productService.adminUpdateProduct(Number(req.params.id), req.validatedBody ?? req.body);
  res.json(ok(p));
});

export const adminDelete = asyncHandler(async (req, res) => {
  await productService.adminDeleteProduct(Number(req.params.id));
  res.json(ok({ deleted: true }));
});
