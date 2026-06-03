import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase, isSupabaseConfigured, getSiteUrl } from "@/lib/supabaseClient";

export type Profile = {
  id: string;
  full_name: string | null;
  phone: string | null;
  role: string;
  kyc_status: string;
  created_at: string;
  updated_at: string;
};

export type SignUpInput = {
  fullName: string;
  phone: string;
  email: string;
  password: string;
};

export type AuthActionResult = {
  ok: boolean;
  error?: string;
  needsEmailConfirmation?: boolean;
};

export type AuthContextValue = {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  configured: boolean;
  signUp: (input: SignUpInput) => Promise<AuthActionResult>;
  signIn: (email: string, password: string) => Promise<AuthActionResult>;
  signInWithGoogle: (redirectTo?: string) => Promise<AuthActionResult>;
  resetPassword: (email: string) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, phone, role, kyc_status, created_at, updated_at")
    .eq("id", userId)
    .maybeSingle();
  if (error) {
    // eslint-disable-next-line no-console
    console.warn("[auth] không đọc được profile:", error.message);
    return null;
  }
  return (data as Profile | null) ?? null;
}

async function ensureProfileRow(user: User): Promise<Profile | null> {
  const existing = await fetchProfile(user.id);
  if (existing) return existing;

  const meta = (user.user_metadata ?? {}) as { full_name?: string; phone?: string };
  const payload = {
    id: user.id,
    full_name: meta.full_name ?? user.email ?? null,
    phone: meta.phone ?? null,
  };
  const { data, error } = await supabase
    .from("profiles")
    .upsert(payload, { onConflict: "id" })
    .select("id, full_name, phone, role, kyc_status, created_at, updated_at")
    .maybeSingle();
  if (error) {
    // eslint-disable-next-line no-console
    console.warn("[auth] không tạo được profile:", error.message);
    return null;
  }
  return (data as Profile | null) ?? null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const mounted = useRef(true);

  const applySession = useCallback(async (nextSession: Session | null) => {
    if (!mounted.current) return;
    setSession(nextSession);
    setUser(nextSession?.user ?? null);
    if (nextSession?.user) {
      const p = await ensureProfileRow(nextSession.user);
      if (mounted.current) setProfile(p);
    } else {
      setProfile(null);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    if (!isSupabaseConfigured) {
      setLoading(false);
      return () => {
        mounted.current = false;
      };
    }

    let unsub: (() => void) | undefined;

    (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        await applySession(data.session ?? null);
      } catch (e) {
        // eslint-disable-next-line no-console
        console.warn("[auth] getSession lỗi:", e);
      } finally {
        if (mounted.current) setLoading(false);
      }

      const sub = supabase.auth.onAuthStateChange((_event, nextSession) => {
        void applySession(nextSession ?? null);
      });
      unsub = () => sub.data.subscription.unsubscribe();
    })();

    return () => {
      mounted.current = false;
      if (unsub) unsub();
    };
  }, [applySession]);

  const signUp = useCallback<AuthContextValue["signUp"]>(async ({ fullName, phone, email, password }) => {
    if (!isSupabaseConfigured) return { ok: false, error: "Supabase chưa được cấu hình." };
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName, phone } },
    });
    if (error) return { ok: false, error: error.message };
    if (data.user) {
      await ensureProfileRow(data.user);
    }
    return { ok: true, needsEmailConfirmation: !data.session };
  }, []);

  const signIn = useCallback<AuthContextValue["signIn"]>(async (email, password) => {
    if (!isSupabaseConfigured) return { ok: false, error: "Supabase chưa được cấu hình." };
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  }, []);

  const signInWithGoogle = useCallback<AuthContextValue["signInWithGoogle"]>(
    async (redirectPath = "/wardrobe") => {
      if (!isSupabaseConfigured) return { ok: false, error: "Supabase chưa được cấu hình." };
      const redirectTo = `${getSiteUrl()}${redirectPath.startsWith("/") ? redirectPath : `/${redirectPath}`}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    },
    [],
  );

  const resetPassword = useCallback<AuthContextValue["resetPassword"]>(async (email) => {
    if (!isSupabaseConfigured) return { ok: false, error: "Supabase chưa được cấu hình." };
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${getSiteUrl()}/login`,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  }, []);

  const signOut = useCallback<AuthContextValue["signOut"]>(async () => {
    if (!isSupabaseConfigured) return;
    await supabase.auth.signOut();
  }, []);

  const refreshProfile = useCallback<AuthContextValue["refreshProfile"]>(async () => {
    if (!user) {
      setProfile(null);
      return;
    }
    const p = await ensureProfileRow(user);
    if (mounted.current) setProfile(p);
  }, [user]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      profile,
      loading,
      configured: isSupabaseConfigured,
      signUp,
      signIn,
      signInWithGoogle,
      resetPassword,
      signOut,
      refreshProfile,
    }),
    [user, session, profile, loading, signUp, signIn, signInWithGoogle, resetPassword, signOut, refreshProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth phải được dùng bên trong AuthProvider");
  }
  return ctx;
}
