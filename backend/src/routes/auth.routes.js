import { Router } from "express";
import * as c from "../controllers/authController.js";
import { validateBody } from "../middlewares/validate.js";
import { registerSchema, loginSchema } from "../validators/schemas.js";
import { requireAuth } from "../middlewares/auth.js";

const r = Router();
r.post("/register", validateBody(registerSchema), c.register);
r.post("/login", validateBody(loginSchema), c.login);
r.get("/me", requireAuth, c.me);

export default r;
