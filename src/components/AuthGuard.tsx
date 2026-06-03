import { useEffect } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useAuth } from "@/lib/authContext";

/**
 * Bọc các trang riêng tư. Khi chưa đăng nhập sẽ redirect sang /login,
 * lưu kèm pathname hiện tại để có thể quay lại sau khi đăng nhập.
 */
export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loading, configured } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate({
        to: "/login",
        search: { redirect: pathname || "/" },
        replace: true,
      });
    }
  }, [user, loading, navigate, pathname]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <span className="tracking-luxe text-sm text-muted-foreground">Đang tải tài khoản…</span>
      </div>
    );
  }

  if (!configured) {
    return (
      <div className="mx-auto max-w-xl px-6 py-20 text-center">
        <h1 className="font-display text-3xl">Supabase chưa được cấu hình</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Đặt <code>VITE_SUPABASE_URL</code> và <code>VITE_SUPABASE_ANON_KEY</code> rồi redeploy.
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <span className="tracking-luxe text-sm text-muted-foreground">Đang chuyển đến trang đăng nhập…</span>
      </div>
    );
  }

  return <>{children}</>;
}
