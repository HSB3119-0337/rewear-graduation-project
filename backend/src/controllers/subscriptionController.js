import { ok } from "../utils/response.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as subscriptionService from "../services/subscriptionService.js";

export const listPlans = asyncHandler(async (_req, res) => {
  const plans = await subscriptionService.listPlans();
  res.json(ok(plans));
});

export const subscribe = asyncHandler(async (req, res) => {
  const user = await subscriptionService.subscribe(req.user.id, (req.validatedBody ?? req.body).planId);
  res.json(ok(user));
});

export const cancel = asyncHandler(async (req, res) => {
  const user = await subscriptionService.cancelSubscription(req.user.id);
  res.json(ok(user));
});
