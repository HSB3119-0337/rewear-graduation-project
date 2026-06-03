import { ok } from "../utils/response.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as userService from "../services/userService.js";

export const getMe = asyncHandler(async (req, res) => {
  const user = await userService.getProfile(req.user.id);
  res.json(ok(user));
});

export const updateMe = asyncHandler(async (req, res) => {
  const user = await userService.updateProfile(req.user.id, req.validatedBody ?? req.body);
  res.json(ok(user));
});

export const getMySubscription = asyncHandler(async (req, res) => {
  const sub = await userService.getSubscriptionForUser(req.user.id);
  res.json(ok(sub));
});
