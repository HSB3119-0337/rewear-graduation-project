import { createClient } from "@supabase/supabase-js";
import { env } from "../config/env.js";
import { AppError } from "../utils/response.js";

let _client;

function getClient() {
  if (!_client && env.supabaseUrl && env.supabaseServiceRoleKey) {
    _client = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return _client;
}

export function isSupabaseKycStorageEnabled() {
  return Boolean(env.supabaseUrl && env.supabaseServiceRoleKey);
}

function extFromMime(mimeType) {
  if (mimeType === "image/jpeg") return ".jpg";
  if (mimeType === "image/png") return ".png";
  if (mimeType === "image/webp") return ".webp";
  return ".bin";
}

/**
 * Upload buffer vào Supabase Storage (bucket public).
 * Tạo bucket `kyc` (hoặc SUPABASE_KYC_BUCKET) trong Dashboard và set Public.
 */
export async function uploadKycImage(buffer, mimeType, userId, side) {
  const client = getClient();
  if (!client) {
    throw new AppError("Supabase Storage chưa được cấu hình.", 500, "STORAGE_CONFIG");
  }

  const ext = extFromMime(mimeType);
  const objectPath = `${userId}/${Date.now()}-${side}${ext}`;
  const { error } = await client.storage.from(env.supabaseKycBucket).upload(objectPath, buffer, {
    contentType: mimeType,
    upsert: true,
  });

  if (error) {
    throw new AppError(`Upload thất bại: ${error.message}`, 500, "STORAGE_UPLOAD");
  }

  const { data } = client.storage.from(env.supabaseKycBucket).getPublicUrl(objectPath);
  return data.publicUrl;
}
