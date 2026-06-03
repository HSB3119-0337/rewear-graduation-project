import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Làm sạch giá trị env: bỏ khoảng trắng đầu/cuối, dấu nháy bao quanh và toàn bộ \r/\n.
 * Vercel/Render đôi khi giữ nguyên newline khi paste key — dẫn đến header xấu, fetch ném
 * "Failed to execute 'fetch' on 'Window': Invalid value".
 */
function cleanEnv(raw: string | undefined): string {
  if (!raw) return "";
  return raw
    .trim()
    .replace(/^['"]+|['"]+$/g, "")
    .replace(/[\r\n\t]/g, "")
    .trim();
}

const url = cleanEnv(import.meta.env.VITE_SUPABASE_URL as string | undefined);
const anonKey = cleanEnv(import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined);
const siteUrl = cleanEnv(import.meta.env.VITE_SITE_URL as string | undefined);

function isValidUrl(value: string): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function isLikelyJwt(value: string): boolean {
  if (!value) return false;
  const parts = value.split(".");
  if (parts.length !== 3) return false;
  return parts.every((p) => /^[A-Za-z0-9_-]+$/.test(p));
}

const urlOk = isValidUrl(url);
const keyOk = isLikelyJwt(anonKey);

export type SupabaseConfigStatus = {
  ok: boolean;
  urlPresent: boolean;
  urlOk: boolean;
  keyPresent: boolean;
  keyOk: boolean;
  /** Mô tả ngắn gọn để hiển thị cho dev — không bao giờ chứa giá trị key. */
  message: string | null;
};

export const supabaseConfig: SupabaseConfigStatus = (() => {
  const urlPresent = url.length > 0;
  const keyPresent = anonKey.length > 0;
  if (!urlPresent || !keyPresent) {
    return {
      ok: false,
      urlPresent,
      urlOk: false,
      keyPresent,
      keyOk: false,
      message:
        !urlPresent && !keyPresent
          ? "Thiếu cả VITE_SUPABASE_URL và VITE_SUPABASE_ANON_KEY."
          : !urlPresent
            ? "Thiếu VITE_SUPABASE_URL."
            : "Thiếu VITE_SUPABASE_ANON_KEY.",
    };
  }
  if (!urlOk) {
    return {
      ok: false,
      urlPresent,
      urlOk,
      keyPresent,
      keyOk,
      message: "VITE_SUPABASE_URL không phải URL hợp lệ (cần dạng https://xxxxx.supabase.co).",
    };
  }
  if (!keyOk) {
    return {
      ok: false,
      urlPresent,
      urlOk,
      keyPresent,
      keyOk,
      message:
        "VITE_SUPABASE_ANON_KEY không đúng định dạng JWT — có thể bị dính khoảng trắng/newline hoặc bị cắt khi paste vào Vercel.",
    };
  }
  return { ok: true, urlPresent, urlOk, keyPresent, keyOk, message: null };
})();

/** True khi cả URL và anon key đều có và đúng định dạng. */
export const isSupabaseConfigured = supabaseConfig.ok;

if (!isSupabaseConfigured && typeof window !== "undefined") {
  // eslint-disable-next-line no-console
  console.warn("[supabase] Auth không hoạt động:", supabaseConfig.message);
}

const isBrowser = typeof window !== "undefined";

/**
 * Supabase client dùng chung cho cả client/server (SSR).
 * Trên server không lưu session, không refresh token, không đọc URL hash.
 * Nếu env không hợp lệ, vẫn tạo client bằng placeholder để app không crash khi import —
 * mọi action sẽ trả lỗi cấu hình ở tầng AuthContext.
 */
export const supabase: SupabaseClient = createClient(
  isSupabaseConfigured ? url : "https://placeholder.supabase.co",
  isSupabaseConfigured
    ? anonKey
    : "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJwbGFjZWhvbGRlciJ9.placeholder",
  {
    auth: {
      persistSession: isBrowser && isSupabaseConfigured,
      autoRefreshToken: isBrowser && isSupabaseConfigured,
      detectSessionInUrl: isBrowser && isSupabaseConfigured,
      storageKey: "rewear-auth",
    },
  },
);

export function getSiteUrl(): string {
  if (siteUrl) return siteUrl;
  if (typeof window !== "undefined") return window.location.origin;
  return "http://localhost:5173";
}
