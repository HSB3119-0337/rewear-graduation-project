import { Router } from "express";
import * as c from "../controllers/filterController.js";

const r = Router();
r.get("/options", c.options);

export default r;
