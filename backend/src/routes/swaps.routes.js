import { Router } from "express";
import * as c from "../controllers/swapController.js";
import { requireAuth } from "../middlewares/auth.js";
import { validateBody } from "../middlewares/validate.js";
import { swapCreateSchema } from "../validators/schemas.js";

const r = Router();
r.use(requireAuth);
r.post("/", validateBody(swapCreateSchema), c.create);
r.get("/me", c.listMine);

export default r;
