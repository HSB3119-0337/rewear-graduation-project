import { Router } from "express";
import * as c from "../controllers/dashboardController.js";
import { requireAuth } from "../middlewares/auth.js";

const r = Router();
r.use(requireAuth);
r.get("/me", c.me);

export default r;
