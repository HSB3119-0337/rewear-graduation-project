import { ok } from "../utils/response.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as sizeAssistantService from "../services/sizeAssistantService.js";

export const recommend = asyncHandler(async (req, res) => {
  const out = await sizeAssistantService.recommend(req.validatedBody ?? req.body);
  res.json(ok(out));
});
