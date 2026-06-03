import { Router } from "express";
import * as c from "../controllers/kycController.js";
import { requireAuth } from "../middlewares/auth.js";
import { uploadKyc } from "../middlewares/multerKyc.js";

const upload = uploadKyc.fields([
  { name: "front", maxCount: 1 },
  { name: "back", maxCount: 1 },
]);

const r = Router();
r.use(requireAuth);
r.post("/upload", upload, c.upload);
r.get("/status", c.status);

export default r;
