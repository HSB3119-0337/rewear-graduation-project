import { Router } from "express";
import * as c from "../controllers/sizeAssistantController.js";
import { validateBody } from "../middlewares/validate.js";
import { recommendSizeSchema } from "../validators/schemas.js";

const r = Router();
r.post("/recommend", validateBody(recommendSizeSchema), c.recommend);

export default r;
