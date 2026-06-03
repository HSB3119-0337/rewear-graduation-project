import { Router } from "express";
import * as rc from "../controllers/recommendationController.js";

const r = Router();

r.get("/for-you", rc.forYou);
r.get("/similar/:productId", rc.similar);
r.get("/complete-look/:productId", rc.completeLook);
r.get("/trending", rc.trending);
r.get("/available", rc.available);
r.get("/wardrobe", rc.wardrobe);

export default r;
