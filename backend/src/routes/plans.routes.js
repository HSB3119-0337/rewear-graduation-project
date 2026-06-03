import { Router } from "express";
import * as c from "../controllers/subscriptionController.js";

const r = Router();
r.get("/", c.listPlans);

export default r;
