import { ok } from "../utils/response.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as filterService from "../services/filterService.js";

export const options = asyncHandler(async (_req, res) => {
  const data = await filterService.filterOptions();
  res.json(ok(data));
});
