import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { useAuth } from "@/lib/authContext";
import { supabaseConfig } from "@/lib/supabaseClient";
import { OAuthButtons } from "@/components/auth/OAuthButtons";

type LoginSearch = { redirect?: string };

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Đăng nhập — REWEAR" }] }),
  validateSearch: (search: Record<string, unknown>): LoginSearch => ({
    redirect: typeof search.redirect === "string" ? search.redirect : undefined,
  }),
  component: LoginPage,
});

function LoginPage() {
  const { signIn, user, loading, configured } = useAuth();
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const redirectTo = search.redirect && search.redirect.startsWith("/") ? search.redirect : "/wardrobe";

  useEffect(() => {
    if (!loading && user) {
      navigate({ to: redirectTo, replace: true });
    }
  }, [user, loading, navigate, redirectTo]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email || !password) {
      setError("Vui lòng nhập email và mật khẩu.");
      return;
    }
    setSubmitting(true);
    const result = await signIn(email, password);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error ?? "Đăng nhập thất bại.");
      return;
    }
    navigate({ to: redirectTo, replace: true });
  };

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <div className="mx-auto max-w-md px-6 py-16">
        <span className="tracking-luxe text-sage-foreground">Tài khoản</span>
        <h1 className="mt-2 font-display text-4xl">Đăng nhập</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Đăng nhập để xem tủ đồ cá nhân và xác nhận thuê.
          {redirectTo === "/cart/checkout" && (
            <span className="mt-1 block text-sage-foreground">
              Giỏ hàng của bạn sẽ được giữ nguyên sau khi đăng nhập.
            </span>
          )}
        </p>

        {!configured && (
          <div className="mt-6 rounded-md border border-destructive/40 bg-destructive/5 p-4 text-sm">
            <div className="font-medium text-destructive">Supabase chưa cấu hình đúng</div>
            <p className="mt-2 text-foreground">
              {supabaseConfig.message ?? "Thiếu biến môi trường VITE_SUPABASE_*."}
            </p>
            <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
              <li>· VITE_SUPABASE_URL: {supabaseConfig.urlPresent ? (supabaseConfig.urlOk ? "OK" : "có nhưng SAI định dạng") : "thiếu"}</li>
              <li>· VITE_SUPABASE_ANON_KEY: {supabaseConfig.keyPresent ? (supabaseConfig.keyOk ? "OK" : "có nhưng SAI định dạng") : "thiếu"}</li>
            </ul>
            <p className="mt-3 text-xs text-muted-foreground">
              Trên Vercel: Settings → Environment Variables, paste lại không có dấu nháy/khoảng trắng/xuống dòng, rồi <strong className="text-foreground">Redeploy</strong>.
            </p>
          </div>
        )}

        <form className="mt-10 space-y-5" onSubmit={handleSubmit}>
          <Field
            label="Email"
            type="email"
            value={email}
            onChange={setEmail}
            autoComplete="email"
            required
          />
          <Field
            label="Mật khẩu"
            type="password"
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
            required
          />
          <div className="text-right">
            <Link
              to="/forgot-password"
              className="text-xs text-muted-foreground underline hover:text-foreground"
            >
              Quên mật khẩu?
            </Link>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <button
            type="submit"
            disabled={submitting || !configured}
            className="tracking-luxe mt-4 w-full rounded-full bg-foreground py-3 text-sm text-background transition hover:bg-foreground/85 disabled:opacity-50"
          >
            {submitting ? "Đang đăng nhập…" : "Đăng nhập"}
          </button>
        </form>

        <div className="mt-8">
          <OAuthButtons redirectTo={redirectTo} />
        </div>

        <p className="mt-8 text-sm text-muted-foreground">
          Chưa có tài khoản?{" "}
          <Link
            to="/signup"
            search={search.redirect ? { redirect: search.redirect } : undefined}
            className="border-b border-foreground/40 text-foreground hover:border-foreground"
          >
            Đăng ký
          </Link>
        </p>
      </div>
      <SiteFooter />
    </div>
  );
}

function Field({
  label,
  type,
  value,
  onChange,
  required,
  autoComplete,
}: {
  label: string;
  type: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  autoComplete?: string;
}) {
  return (
    <label className="block">
      <span className="tracking-luxe mb-1 block text-xs text-sage-foreground">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        autoComplete={autoComplete}
        className="w-full border-b border-border bg-transparent py-2 text-base outline-none focus:border-foreground"
      />
    </label>
  );
}
