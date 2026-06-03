import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";

import { getCorsOriginOption } from "./config/env.js";
import authRoutes from "./routes/auth.routes.js";
import usersRoutes from "./routes/users.routes.js";
import productsRoutes from "./routes/products.routes.js";
import filtersRoutes from "./routes/filters.routes.js";
import sizeAssistantRoutes from "./routes/sizeAssistant.routes.js";
import plansRoutes from "./routes/plans.routes.js";
import subscriptionsRoutes from "./routes/subscriptions.routes.js";
import ordersRoutes from "./routes/orders.routes.js";
import swapsRoutes from "./routes/swaps.routes.js";
import stationsRoutes from "./routes/stations.routes.js";
import kycRoutes from "./routes/kyc.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import recommendationsRoutes from "./routes/recommendations.routes.js";

import { errorHandler, notFoundHandler } from "./middlewares/errorHandler.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();

app.use(
  cors({
    origin: getCorsOriginOption(),
    credentials: true,
  }),
);
app.use(express.json({ limit: "2mb" }));

app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

app.get("/api/health", (_req, res) => {
  res.json({ success: true, data: { ok: true } });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/products", productsRoutes);
app.use("/api/filters", filtersRoutes);
app.use("/api/size-assistant", sizeAssistantRoutes);
app.use("/api/plans", plansRoutes);
app.use("/api/subscriptions", subscriptionsRoutes);
app.use("/api/orders", ordersRoutes);
app.use("/api/swaps", swapsRoutes);
app.use("/api/stations", stationsRoutes);
app.use("/api/kyc", kycRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/recommendations", recommendationsRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
