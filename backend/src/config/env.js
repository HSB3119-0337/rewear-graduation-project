import dotenv from "dotenv";

dotenv.config();

function parseAllowedOrigins() {
  const raw = process.env.ALLOWED_ORIGINS?.trim();
  if (raw) {
    return raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  const single = process.env.FRONTEND_URL?.trim();
  if (single) return [single];
  return [];
}

const env = {
  port: Number(process.env.PORT) || 5000,
  jwtSecret: process.env.JWT_SECRET || "dev-secret-change-me",
  databaseUrl: process.env.DATABASE_URL,
  nodeEnv: process.env.NODE_ENV || "development",
  allowedOrigins: parseAllowedOrigins(),
  supabaseUrl: process.env.SUPABASE_URL?.trim() || "",
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "",
  supabaseKycBucket: process.env.SUPABASE_KYC_BUCKET?.trim() || "kyc",
};

if (!env.databaseUrl && env.nodeEnv !== "test") {
  console.warn("Warning: DATABASE_URL is not set.");
}

/** CORS: dev mặc định mở; production bắt buộc FRONTEND_URL hoặc ALLOWED_ORIGINS. */
export function getCorsOriginOption() {
  const { allowedOrigins, nodeEnv } = env;
  if (allowedOrigins.length === 0) {
    if (nodeEnv === "production") {
      return (origin, cb) => {
        if (!origin) return cb(null, true);
        cb(null, false);
      };
    }
    return true;
  }
  return (origin, cb) => {
    if (!origin) return cb(null, true);
    if (allowedOrigins.includes(origin)) return cb(null, true);
    try {
      const host = new URL(origin).hostname;
      if (host.endsWith(".vercel.app") || host === "vercel.app") return cb(null, true);
      if (host === "localhost" || host === "127.0.0.1") return cb(null, true);
    } catch {
      // ignore invalid origin
    }
    cb(null, false);
  };
}

export { env };
