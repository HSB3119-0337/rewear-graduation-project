import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { useAuth } from "@/lib/authContext";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [{ title: "Quên mật khẩu — REWEAR" }] }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const { resetPassword, configured } = useAuth();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim()) {
      setError("Vui lòng nhập email.");
      return;
    }
    setSubmitting(true);
    const result = await resetPassword(email.trim());
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error ?? "Không gửi được email.");
      return;
    }
    setSent(true);
  };

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <div className="mx-auto max-w-md px-6 py-16">
        <span className="tracking-luxe text-sage-foreground">Tài khoản</span>
        <h1 className="mt-2 font-display text-4xl">Quên mật khẩu</h1>

        {sent ? (
          <div className="mt-8 border border-border p-6 text-sm">
            <p>
              Nếu email <strong>{email}</strong> tồn tại, bạn sẽ nhận link đặt lại mật khẩu.
            </p>
            <Link to="/login" className="tracking-luxe mt-6 inline-block border-b border-foreground pb-1">
              Quay lại đăng nhập
            </Link>
          </div>
        ) : (
          <form className="mt-10 space-y-5" onSubmit={handleSubmit}>
            <label className="block">
              <span className="tracking-luxe mb-1 block text-xs text-sage-foreground">Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full border-b border-border bg-transparent py-2 outline-none focus:border-foreground"
              />
            </label>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <button
              type="submit"
              disabled={submitting || !configured}
              className="tracking-luxe w-full rounded-full bg-foreground py-3 text-sm text-background disabled:opacity-50"
            >
              {submitting ? "Đang gửi…" : "Gửi link đặt lại mật khẩu"}
            </button>
          </form>
        )}
      </div>
      <SiteFooter />
    </div>
  );
}
