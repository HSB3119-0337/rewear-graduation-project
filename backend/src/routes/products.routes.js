import { Router } from "express";
import * as pc from "../controllers/productController.js";
import * as hc from "../controllers/hygieneController.js";
import { validateQuery } from "../middlewares/validate.js";
import { productListQuerySchema } from "../validators/schemas.js";

const r = Router();
r.get("/", validateQuery(productListQuerySchema), pc.list);
r.get("/:id/hygiene", hc.getForProduct);
r.get("/:id", pc.getOne);

export default r;
