import { Router } from "express";
import * as c from "../controllers/subscriptionController.js";
import { requireAuth } from "../middlewares/auth.js";
import { validateBody } from "../middlewares/validate.js";
import { subscribeSchema } from "../validators/schemas.js";

const r = Router();
r.post("/subscribe", requireAuth, validateBody(subscribeSchema), c.subscribe);
r.put("/cancel", requireAuth, c.cancel);

export default r;
