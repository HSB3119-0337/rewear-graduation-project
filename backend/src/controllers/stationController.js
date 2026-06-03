import { ok } from "../utils/response.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as stationService from "../services/stationService.js";

export const list = asyncHandler(async (_req, res) => {
  const rows = await stationService.listStations();
  res.json(ok(rows));
});

export const nearby = asyncHandler(async (req, res) => {
  const rows = await stationService.nearbyStations(req.query.district);
  res.json(ok(rows));
});

export const adminCreate = asyncHandler(async (req, res) => {
  const row = await stationService.adminCreateStation(req.validatedBody ?? req.body);
  res.status(201).json(ok(row));
});

export const adminUpdate = asyncHandler(async (req, res) => {
  const row = await stationService.adminUpdateStation(Number(req.params.id), req.validatedBody ?? req.body);
  res.json(ok(row));
});

export const adminDelete = asyncHandler(async (req, res) => {
  await stationService.adminDeleteStation(Number(req.params.id));
  res.json(ok({ deleted: true }));
});
