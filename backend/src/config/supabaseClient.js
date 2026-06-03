import { createClient } from "@supabase/supabase-js";
import { env } from "./env.js";

let _client = null;

/** Supabase admin client (service role) — dùng cho recommendation data & aggregates. */
export function getSupabaseAdmin() {
  if (!_client && env.supabaseUrl && env.supabaseServiceRoleKey) {
    _client = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return _client;
}

export function isSupabaseConfigured() {
  return Boolean(env.supabaseUrl && env.supabaseServiceRoleKey);
}
