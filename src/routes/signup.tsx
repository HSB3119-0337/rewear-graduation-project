import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { useAuth } from "@/lib/authContext";
import { OAuthButtons } from "@/components/auth/OAuthButtons";

type SignupSearch = { redirect?: string };

export const Route = createFileRoute("/signup")({
  head: () => ({ meta: [{ title: "Đăng ký — REWEAR" }] }),
  validateSearch: (search: Record<string, unknown>): SignupSearch => ({
    redirect: typeof search.redirect === "string" ? search.redirect : undefined,
  }),
  component: SignupPage,
});

function SignupPage() {
  const { signUp, user, loading, configured } = useAuth();
  const navigate = useNavigate();
  const search = Route.useSearch();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingConfirmation, setPendingConfirmation] = useState(false);

  const redirectTo = search.redirect && search.redirect.startsWith("/") ? search.redirect : "/wardrobe";

  useEffect(() => {
    if (!loading && user) {
      navigate({ to: redirectTo, replace: true });
    }
  }, [user, loading, navigate, redirectTo]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!fullName || !email || !password) {
      setError("Vui lòng nhập đầy đủ thông tin.");
      return;
    }
    if (password.length < 6) {
      setError("Mật khẩu cần tối thiểu 6 ký tự.");
      return;
    }
    setSubmitting(true);
    const result = await signUp({ fullName, phone, email, password });
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error ?? "Đăng ký thất bại.");
      return;
    }
    if (result.needsEmailConfirmation) {
      setPendingConfirmation(true);
      return;
    }
    navigate({ to: redirectTo, replace: true });
  };

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <div className="mx-auto max-w-md px-6 py-16">
        <span className="tracking-luxe text-sage-foreground">Tài khoản</span>
        <h1 className="mt-2 font-display text-4xl">Đăng ký</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Tạo tài khoản REWEAR để thuê đồ và quản lý tủ đồ cá nhân.
        </p>

        {!configured && (
          <div className="mt-6 rounded-md border border-border bg-muted/40 p-4 text-sm">
            Supabase chưa được cấu hình. Đặt <code>VITE_SUPABASE_URL</code> và{" "}
            <code>VITE_SUPABASE_ANON_KEY</code> rồi redeploy.
          </div>
        )}

        {pendingConfirmation ? (
          <div className="mt-10 border border-border bg-background p-6">
            <h2 className="font-display text-xl">Kiểm tra email của bạn</h2>
            <p className="mt-3 text-sm text-muted-foreground">
              Chúng tôi đã gửi email xác nhận đến <strong className="text-foreground">{email}</strong>. Sau khi xác nhận, bạn có thể{" "}
              <Link to="/login" className="border-b border-foreground/40 text-foreground">
                đăng nhập
              </Link>{" "}
              để bắt đầu thuê đồ.
            </p>
          </div>
        ) : (
          <form className="mt-10 space-y-5" onSubmit={handleSubmit}>
            <Field
              label="Họ và tên"
              type="text"
              value={fullName}
              onChange={setFullName}
              autoComplete="name"
              required
            />
            <Field
              label="Số điện thoại"
              type="tel"
              value={phone}
              onChange={setPhone}
              autoComplete="tel"
            />
            <Field
              label="Email"
              type="email"
              value={email}
              onChange={setEmail}
              autoComplete="email"
              required
            />
            <Field
              label="Mật khẩu (≥ 6 ký tự)"
              type="password"
              value={password}
              onChange={setPassword}
              autoComplete="new-password"
              required
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
            <button
              type="submit"
              disabled={submitting || !configured}
              className="tracking-luxe mt-4 w-full rounded-full bg-foreground py-3 text-sm text-background transition hover:bg-foreground/85 disabled:opacity-50"
            >
              {submitting ? "Đang tạo tài khoản…" : "Đăng ký"}
            </button>
          </form>
        )}

        {!pendingConfirmation && (
          <div className="mt-8">
            <OAuthButtons redirectTo={redirectTo} />
          </div>
        )}

        <p className="mt-8 text-sm text-muted-foreground">
          Đã có tài khoản?{" "}
          <Link
            to="/login"
            search={search.redirect ? { redirect: search.redirect } : undefined}
            className="border-b border-foreground/40 text-foreground hover:border-foreground"
          >
            Đăng nhập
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
