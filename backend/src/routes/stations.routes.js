import { Router } from "express";
import * as c from "../controllers/stationController.js";

const r = Router();
r.get("/", c.list);
r.get("/nearby", c.nearby);

export default r;
