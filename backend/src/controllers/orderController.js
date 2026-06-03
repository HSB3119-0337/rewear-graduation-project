import { ok } from "../utils/response.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as orderService from "../services/orderService.js";

export const create = asyncHandler(async (req, res) => {
  const order = await orderService.createOrder(req.user.id, req.validatedBody ?? req.body);
  res.status(201).json(ok(order));
});

export const listMine = asyncHandler(async (req, res) => {
  const orders = await orderService.listMyOrders(req.user.id);
  res.json(ok(orders));
});

export const getOne = asyncHandler(async (req, res) => {
  const order = await orderService.getOrder(req.user.id, Number(req.params.id), req.user.role);
  res.json(ok(order));
});

export const adminUpdateStatus = asyncHandler(async (req, res) => {
  const order = await orderService.adminUpdateOrderStatus(Number(req.params.id), req.validatedBody ?? req.body.status);
  res.json(ok(order));
});
