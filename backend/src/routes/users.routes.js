import { Router } from "express";
import * as c from "../controllers/userController.js";
import { requireAuth } from "../middlewares/auth.js";
import { validateBody } from "../middlewares/validate.js";
import { updateMeSchema } from "../validators/schemas.js";

const r = Router();
r.use(requireAuth);
r.get("/me", c.getMe);
r.put("/me", validateBody(updateMeSchema), c.updateMe);
r.get("/me/subscription", c.getMySubscription);

export default r;
