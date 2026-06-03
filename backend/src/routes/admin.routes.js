import { Router } from "express";
import * as productController from "../controllers/productController.js";
import * as orderController from "../controllers/orderController.js";
import * as swapController from "../controllers/swapController.js";
import * as stationController from "../controllers/stationController.js";
import * as kycController from "../controllers/kycController.js";
import * as hygieneController from "../controllers/hygieneController.js";
import { requireAuth, requireAdmin } from "../middlewares/auth.js";
import { validateBody } from "../middlewares/validate.js";
import {
  productAdminSchema,
  productAdminUpdateSchema,
  stationAdminSchema,
  stationAdminUpdateSchema,
  orderStatusSchema,
  swapStatusSchema,
  hygieneLogSchema,
} from "../validators/schemas.js";

const r = Router();
r.use(requireAuth, requireAdmin);

r.post("/products", validateBody(productAdminSchema), productController.adminCreate);
r.put("/products/:id", validateBody(productAdminUpdateSchema), productController.adminUpdate);
r.delete("/products/:id", productController.adminDelete);
r.post("/products/:id/hygiene", validateBody(hygieneLogSchema), hygieneController.adminCreate);

r.put("/orders/:id/status", validateBody(orderStatusSchema), orderController.adminUpdateStatus);

r.get("/swaps", swapController.adminList);
r.put("/swaps/:id/status", validateBody(swapStatusSchema), swapController.adminUpdateStatus);

r.post("/stations", validateBody(stationAdminSchema), stationController.adminCreate);
r.put("/stations/:id", validateBody(stationAdminUpdateSchema), stationController.adminUpdate);
r.delete("/stations/:id", stationController.adminDelete);

r.get("/kyc", kycController.adminList);
r.put("/kyc/:userId/approve", kycController.adminApprove);
r.put("/kyc/:userId/reject", kycController.adminReject);

export default r;
