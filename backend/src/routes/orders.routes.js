import { Router } from "express";
import * as c from "../controllers/orderController.js";
import { requireAuth } from "../middlewares/auth.js";
import { validateBody } from "../middlewares/validate.js";
import { orderCreateSchema } from "../validators/schemas.js";

const r = Router();
r.use(requireAuth);
r.post("/", validateBody(orderCreateSchema), c.create);
r.get("/me", c.listMine);
r.get("/:id", c.getOne);

export default r;
