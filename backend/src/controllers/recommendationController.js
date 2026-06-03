import { ok } from "../utils/response.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as recommendationService from "../services/recommendationService.js";

export const forYou = asyncHandler(async (req, res) => {
  const userId = req.query.userId?.trim() || null;
  const limit = Math.min(Number(req.query.limit) || 8, 24);
  const data = await recommendationService.getRecommendedForUser(userId, limit);
  res.json(ok(data));
});

export const similar = asyncHandler(async (req, res) => {
  const productId = req.params.productId;
  const userId = req.query.userId?.trim() || null;
  const limit = Math.min(Number(req.query.limit) || 8, 24);
  const data = await recommendationService.getSimilarItems(productId, userId, limit);
  res.json(ok(data));
});

export const completeLook = asyncHandler(async (req, res) => {
  const productId = req.params.productId;
  const limit = Math.min(Number(req.query.limit) || 6, 12);
  const data = await recommendationService.getCompleteLook(productId, limit);
  res.json(ok(data));
});

export const trending = asyncHandler(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 8, 24);
  const data = await recommendationService.getTrendingRentals(limit);
  res.json(ok(data));
});

export const available = asyncHandler(async (req, res) => {
  const userId = req.query.userId?.trim() || null;
  const date = req.query.date?.trim();
  const limit = Math.min(Number(req.query.limit) || 8, 24);
  const data = await recommendationService.getAvailableRecommendations(userId, date, limit);
  res.json(ok(data));
});

export const wardrobe = asyncHandler(async (req, res) => {
  const userId = req.query.userId?.trim() || null;
  const remainingCredits = req.query.remainingCredits
    ? Number(req.query.remainingCredits)
    : null;
  const limit = Math.min(Number(req.query.limit) || 8, 24);
  const data = await recommendationService.getWardrobeRecommendations(
    userId,
    Number.isFinite(remainingCredits) ? remainingCredits : null,
    limit,
  );
  res.json(ok(data));
});
