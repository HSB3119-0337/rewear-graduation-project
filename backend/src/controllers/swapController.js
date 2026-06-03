import { ok } from "../utils/response.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as swapService from "../services/swapService.js";

export const create = asyncHandler(async (req, res) => {
  const swap = await swapService.createSwap(req.user.id, req.validatedBody ?? req.body);
  res.status(201).json(ok(swap));
});

export const listMine = asyncHandler(async (req, res) => {
  const rows = await swapService.listMySwaps(req.user.id);
  res.json(ok(rows));
});

export const adminList = asyncHandler(async (_req, res) => {
  const rows = await swapService.adminListSwaps();
  res.json(ok(rows));
});

export const adminUpdateStatus = asyncHandler(async (req, res) => {
  const row = await swapService.adminUpdateSwapStatus(Number(req.params.id), req.validatedBody ?? req.body.status);
  res.json(ok(row));
});
