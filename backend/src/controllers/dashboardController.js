import { ok } from "../utils/response.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as dashboardService from "../services/dashboardService.js";

export const me = asyncHandler(async (req, res) => {
  const data = await dashboardService.dashboardForUser(req.user.id);
  res.json(ok(data));
});
