import { ok } from "../utils/response.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as authService from "../services/authService.js";

export const register = asyncHandler(async (req, res) => {
  const out = await authService.register(req.validatedBody ?? req.body);
  res.status(201).json(ok(out));
});

export const login = asyncHandler(async (req, res) => {
  const out = await authService.login(req.validatedBody ?? req.body);
  res.json(ok(out));
});

export const me = asyncHandler(async (req, res) => {
  const user = await authService.getMe(req.user.id);
  res.json(ok(user));
});
