import { useState } from "react";
import { useAuth } from "@/lib/authContext";

export function OAuthButtons({ redirectTo = "/wardrobe" }: { redirectTo?: string }) {
  const { signInWithGoogle, configured } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogle = async () => {
    setError(null);
    setBusy(true);
    const result = await signInWithGoogle(redirectTo);
    setBusy(false);
    if (!result.ok) setError(result.error ?? "Không đăng nhập được bằng Google.");
  };

  return (
    <div className="space-y-3">
      <div className="relative py-2">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center">
          <span className="bg-background px-3 text-xs text-muted-foreground">hoặc</span>
        </div>
      </div>
      <button
        type="button"
        disabled={!configured || busy}
        onClick={handleGoogle}
        className="tracking-luxe w-full rounded-full border border-border py-3 text-sm transition hover:border-foreground disabled:opacity-50"
      >
        {busy ? "Đang chuyển…" : "Tiếp tục với Google"}
      </button>
      {error && <p className="text-center text-xs text-destructive">{error}</p>}
      <p className="text-center text-[11px] text-muted-foreground">
        Cần bật Google provider trong Supabase Dashboard → Authentication → Providers.
      </p>
    </div>
  );
}
