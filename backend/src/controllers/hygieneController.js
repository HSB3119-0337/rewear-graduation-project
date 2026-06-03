import { ok } from "../utils/response.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as hygieneService from "../services/hygieneService.js";

export const getForProduct = asyncHandler(async (req, res) => {
  const data = await hygieneService.listHygiene(Number(req.params.id));
  res.json(ok(data));
});

export const adminCreate = asyncHandler(async (req, res) => {
  const log = await hygieneService.adminAddHygiene(Number(req.params.id), req.validatedBody ?? req.body, req.user.id);
  res.status(201).json(ok(log));
});
