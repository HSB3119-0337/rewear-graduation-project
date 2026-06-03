import { ok } from "../utils/response.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as kycService from "../services/kycService.js";

export const upload = asyncHandler(async (req, res) => {
  const doc = await kycService.saveKycUpload(req.user.id, req.files);
  res.status(201).json(ok(doc));
});

export const status = asyncHandler(async (req, res) => {
  const s = await kycService.kycStatus(req.user.id);
  res.json(ok(s));
});

export const adminList = asyncHandler(async (_req, res) => {
  const rows = await kycService.adminListKyc();
  res.json(ok(rows));
});

export const adminApprove = asyncHandler(async (req, res) => {
  const out = await kycService.adminApproveKyc(Number(req.params.userId), req.user.id);
  res.json(ok(out));
});

export const adminReject = asyncHandler(async (req, res) => {
  const out = await kycService.adminRejectKyc(Number(req.params.userId), req.user.id);
  res.json(ok(out));
});
