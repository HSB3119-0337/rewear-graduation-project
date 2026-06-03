export type ApiResponse<T> = { success: true; data: T } | { success: false; error: unknown };

const DEFAULT_DEV_API = "http://localhost:5000/api";
/** Same-origin proxy (Vercel rewrites + Vite dev proxy) — tránh CORS tới Render. */
const PROD_PROXY_API = "/api";

export function getApiBaseUrl() {
  const raw = import.meta.env.VITE_API_URL as string | undefined;
  if (raw?.trim()) return raw.trim();
  if (import.meta.env.PROD) return PROD_PROXY_API;
  return DEFAULT_DEV_API;
}

/** Gợi ý khi deploy Vercel mà cấu hình API chưa tối ưu. */
export function getApiDeployHint(): string | null {
  const base = getApiBaseUrl();
  if (!import.meta.env.PROD) return null;

  if (/onrender\.com/i.test(base)) {
    return (
      "VITE_API_URL đang trỏ thẳng Render — trình duyệt dễ bị CORS hoặc timeout (cold start). " +
      "Trên Vercel đổi thành VITE_API_URL=/api (hoặc xóa biến để dùng mặc định /api), redeploy frontend."
    );
  }

  if (/localhost|127\.0\.0\.1/i.test(base)) {
    return "VITE_API_URL đang là localhost — trên production cần /api (proxy) hoặc URL API public.";
  }

  return null;
}

const FETCH_TIMEOUT_MS = 90_000;

async function fetchWithRetry(url: string, init?: RequestInit, retries = 3): Promise<Response> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const ac = new AbortController();
    const timeoutId = setTimeout(() => ac.abort(), FETCH_TIMEOUT_MS);
    const onUserAbort = () => ac.abort();
    init?.signal?.addEventListener("abort", onUserAbort, { once: true });

    try {
      return await fetch(url, {
        ...init,
        signal: ac.signal,
        mode: "cors",
        headers: {
          Accept: "application/json",
          ...(init?.headers ?? {}),
        },
      });
    } catch (err) {
      lastErr = err;
      if (init?.signal?.aborted) throw err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
      }
    } finally {
      clearTimeout(timeoutId);
      init?.signal?.removeEventListener("abort", onUserAbort);
    }
  }
  throw lastErr;
}

export async function apiGet<T>(path: string, init?: RequestInit): Promise<T> {
  const base = getApiBaseUrl().replace(/\/$/, "");
  const url = path.startsWith("http") ? path : `${base}${path.startsWith("/") ? "" : "/"}${path}`;

  let res: Response;
  try {
    res = await fetchWithRetry(url, init);
  } catch {
    const hint = getApiDeployHint();
    const coldStart =
      import.meta.env.PROD && /onrender\.com/i.test(base)
        ? " Render Free có thể đang khởi động (cold start) — thử tải lại trang sau 30 giây."
        : "";
    throw new Error(hint ?? `NETWORK_ERROR: không kết nối được ${url}.${coldStart}`);
  }

  let json: ApiResponse<T>;
  try {
    json = (await res.json()) as ApiResponse<T>;
  } catch {
    throw new Error(`INVALID_JSON từ ${url}`);
  }

  if (!res.ok) {
    throw new Error(`HTTP ${res.status} từ ${url}`);
  }
  if (!("success" in json) || json.success !== true) {
    throw new Error("API_ERROR");
  }
  return json.data;
}

