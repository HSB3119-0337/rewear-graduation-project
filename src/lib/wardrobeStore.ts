import { useSyncExternalStore } from "react";
import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";

// =============================================================================
// Plan catalog: configuration, không phải dữ liệu user — giữ ở client.
// =============================================================================

/** "pro" is kept for backward-compat with existing DB rows — not shown publicly. */
export type PlanId = "go" | "pro" | "premium";

export type Plan = {
  id: PlanId;
  name: string;
  priceVnd: number;
  monthlyRentalLimit: number;
  maxActiveItems: number;
  shortDesc: string;
  audience: string;
};

/** All plans including legacy "pro" — used only for mappers & data display. */
export const PLANS: Plan[] = [
  {
    id: "go",
    name: "REWEAR Go",
    priceVnd: 499_000,
    monthlyRentalLimit: 4,
    maxActiveItems: 2,
    shortDesc: "Tủ đồ vừa đủ cho người dùng casual.",
    audience: "Casual / sinh viên",
  },
  {
    id: "pro",
    name: "Pro Plan (Legacy)",
    priceVnd: 499_000,
    monthlyRentalLimit: 8,
    maxActiveItems: 4,
    shortDesc: "Gói cũ — không còn bán mới.",
    audience: "Legacy",
  },
  {
    id: "premium",
    name: "REWEAR Pro",
    priceVnd: 1_299_000,
    monthlyRentalLimit: 12,
    maxActiveItems: 6,
    shortDesc: "Tủ đồ rộng cho người dùng cao tần suất.",
    audience: "Công sở / phụ nữ 24–40",
  },
];

/** Public plans shown on pricing page — Pro removed. */
export const PUBLIC_PLANS: Plan[] = PLANS.filter((p) => p.id !== "pro");

export function getPlan(planId: PlanId): Plan {
  const p = PLANS.find((x) => x.id === planId);
  if (!p) throw new Error(`Unknown plan: ${planId}`);
  return p;
}

export function getPlanSafe(planId: string): Plan | null {
  return PLANS.find((x) => x.id === planId) ?? null;
}

// =============================================================================
// Domain types (camelCase) — map từ snake_case của Postgres ở mapper.
// =============================================================================

export type Subscription = {
  planId: PlanId;
  planName: string;
  monthlyRentalLimit: number;
  maxActiveItems: number;
  usedRentalsThisMonth: number;
  resetDate: string;
  status: string;
};

export type RentalType = "One-time Rental" | "Subscription";
export type RentalStatus = "In Use" | "Returning Soon" | "Overdue" | "Returned";

export type Rental = {
  id: string;
  productId: string | null;
  productName: string;
  image: string;
  size: string;
  backupSize: string | null;
  rentalType: RentalType;
  startDate: string;
  returnDate: string;
  eventDate: string | null;
  priceVnd: number | null;
  secondStyleName: string | null;
  status: RentalStatus;
  returnedAt: string | null;
};

export type WishlistItem = {
  id: string;
  productId: string | null;
  productName: string;
  image: string;
  availableSizes: string[];
  status: "Available" | "Coming Soon" | "Rented";
};

export type WardrobeState = {
  userId: string | null;
  subscription: Subscription | null;
  rentals: Rental[];
  wishlist: WishlistItem[];
  loading: boolean;
  error: string | null;
};

const emptyState: WardrobeState = {
  userId: null,
  subscription: null,
  rentals: [],
  wishlist: [],
  loading: false,
  error: null,
};

// =============================================================================
// Tiny external store: useSyncExternalStore-based, SSR-safe.
// =============================================================================

type Listener = () => void;
const listeners = new Set<Listener>();
let state: WardrobeState = emptyState;

function emit() {
  for (const l of listeners) l();
}

function setState(updater: (s: WardrobeState) => WardrobeState) {
  state = updater(state);
  emit();
}

function subscribe(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return state;
}

function getServerSnapshot() {
  return emptyState;
}

export function useWardrobe() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

// =============================================================================
// Selectors
// =============================================================================

export function currentRentals(s: WardrobeState): Rental[] {
  return s.rentals.filter((r) => r.status !== "Returned");
}

export function rentalHistory(s: WardrobeState): Rental[] {
  return s.rentals.filter((r) => r.status === "Returned");
}

export function activeItemsCount(s: WardrobeState): number {
  return currentRentals(s).length;
}

export function remainingRentals(s: WardrobeState): number {
  if (!s.subscription) return 0;
  return Math.max(0, s.subscription.monthlyRentalLimit - s.subscription.usedRentalsThisMonth);
}

// =============================================================================
// Mappers (snake_case → camelCase)
// =============================================================================

type SubscriptionRow = {
  plan_id: string;
  used_rentals_this_month: number;
  reset_date: string;
  status: string;
};

function mapSubscription(row: SubscriptionRow | null): Subscription | null {
  if (!row) return null;
  const plan = getPlanSafe(row.plan_id);
  // Gracefully handle unknown / legacy plan IDs from the database.
  const planId = (plan?.id ?? row.plan_id) as PlanId;
  return {
    planId,
    planName: plan?.name ?? `${row.plan_id} (legacy)`,
    monthlyRentalLimit: plan?.monthlyRentalLimit ?? 0,
    maxActiveItems: plan?.maxActiveItems ?? 0,
    usedRentalsThisMonth: row.used_rentals_this_month,
    resetDate: row.reset_date,
    status: row.status,
  };
}

type RentalRow = {
  id: string;
  product_id: string | null;
  product_name: string;
  product_image: string | null;
  size: string;
  backup_size: string | null;
  rental_type: RentalType;
  start_date: string;
  return_date: string;
  event_date: string | null;
  price_vnd: number | null;
  second_style_name: string | null;
  status: RentalStatus;
  returned_at: string | null;
};

function mapRental(row: RentalRow): Rental {
  return {
    id: row.id,
    productId: row.product_id,
    productName: row.product_name,
    image: row.product_image ?? "",
    size: row.size,
    backupSize: row.backup_size,
    rentalType: row.rental_type,
    startDate: row.start_date,
    returnDate: row.return_date,
    eventDate: row.event_date,
    priceVnd: row.price_vnd,
    secondStyleName: row.second_style_name,
    status: row.status,
    returnedAt: row.returned_at,
  };
}

type WishlistRow = {
  id: string;
  product_id: string | null;
  product_name: string;
  product_image: string | null;
  available_sizes: string[] | null;
  status: WishlistItem["status"];
};

function mapWishlist(row: WishlistRow): WishlistItem {
  return {
    id: row.id,
    productId: row.product_id,
    productName: row.product_name,
    image: row.product_image ?? "",
    availableSizes: row.available_sizes ?? [],
    status: row.status,
  };
}

// =============================================================================
// Loading from Supabase
// =============================================================================

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function defaultResetDate(): string {
  const d = new Date();
  const next = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  return next.toISOString().slice(0, 10);
}

async function loadAll(uid: string) {
  setState((s) => ({ ...s, userId: uid, loading: true, error: null }));

  const [subRes, rentalsRes, wishRes] = await Promise.all([
    supabase
      .from("subscriptions")
      .select("plan_id, used_rentals_this_month, reset_date, status")
      .eq("user_id", uid)
      .maybeSingle(),
    supabase
      .from("rentals")
      .select(
        "id, product_id, product_name, product_image, size, backup_size, rental_type, start_date, return_date, event_date, price_vnd, second_style_name, status, returned_at",
      )
      .eq("user_id", uid)
      .order("created_at", { ascending: false }),
    supabase
      .from("wishlist")
      .select("id, product_id, product_name, product_image, available_sizes, status")
      .eq("user_id", uid)
      .order("created_at", { ascending: false }),
  ]);

  const err = subRes.error ?? rentalsRes.error ?? wishRes.error;
  if (err) {
    setState((s) => ({ ...s, loading: false, error: err.message }));
    // eslint-disable-next-line no-console
    console.warn("[wardrobe] load lỗi:", err.message);
    return;
  }

  setState((s) => ({
    ...s,
    userId: uid,
    subscription: mapSubscription((subRes.data as SubscriptionRow | null) ?? null),
    rentals: ((rentalsRes.data as RentalRow[] | null) ?? []).map(mapRental),
    wishlist: ((wishRes.data as WishlistRow[] | null) ?? []).map(mapWishlist),
    loading: false,
    error: null,
  }));
}

// =============================================================================
// Auto-sync với phiên Supabase (chỉ trên browser).
// =============================================================================

if (typeof window !== "undefined" && isSupabaseConfigured) {
  // Xoá localStorage cũ (mock seed lưu lại từ phiên bản trước).
  try {
    window.localStorage.removeItem("rewear_wardrobe_v1");
  } catch {
    // ignore
  }

  supabase.auth.getSession().then(({ data }) => {
    const uid = data.session?.user?.id ?? null;
    if (uid) void loadAll(uid);
  });

  supabase.auth.onAuthStateChange((_event, session) => {
    const uid = session?.user?.id ?? null;
    if (!uid) {
      setState(() => ({ ...emptyState }));
      return;
    }
    if (state.userId !== uid) {
      void loadAll(uid);
    }
  });
}

/** Buộc tải lại dữ liệu wardrobe (ví dụ sau khi mutation). */
export async function refreshWardrobe() {
  if (!state.userId) return;
  await loadAll(state.userId);
}

// =============================================================================
// Mutations
// =============================================================================

async function requireUser(): Promise<string | null> {
  if (state.userId) return state.userId;
  const { data } = await supabase.auth.getSession();
  return data.session?.user?.id ?? null;
}

export async function choosePlan(planId: PlanId): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured) return { ok: false, error: "Supabase chưa cấu hình." };
  const uid = await requireUser();
  if (!uid) return { ok: false, error: "Bạn cần đăng nhập." };

  const plan = getPlan(planId);
  const existing = state.subscription;

  const payload = {
    user_id: uid,
    plan_id: plan.id,
    used_rentals_this_month:
      existing && existing.planId === plan.id ? existing.usedRentalsThisMonth : 0,
    reset_date: existing?.resetDate ?? defaultResetDate(),
    status: "Active",
  };

  const { data, error } = await supabase
    .from("subscriptions")
    .upsert(payload, { onConflict: "user_id" })
    .select("plan_id, used_rentals_this_month, reset_date, status")
    .maybeSingle();

  if (error) return { ok: false, error: error.message };
  setState((s) => ({ ...s, subscription: mapSubscription((data as SubscriptionRow | null) ?? null) }));
  return { ok: true };
}

export type OneTimeRentalInput = {
  productId?: string;
  productName: string;
  image: string;
  size: string;
  backupSize?: string | null;
  eventDate: string;
  startDate: string;
  returnDate: string;
  priceVnd: number;
  secondStyleName?: string;
};

export async function addOneTimeRental(
  input: OneTimeRentalInput,
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured) return { ok: false, error: "Supabase chưa cấu hình." };
  const uid = await requireUser();
  if (!uid) return { ok: false, error: "Bạn cần đăng nhập." };

  const { data, error } = await supabase
    .from("rentals")
    .insert({
      user_id: uid,
      product_id: input.productId ?? null,
      product_name: input.productName,
      product_image: input.image,
      size: input.size,
      backup_size: input.backupSize ?? null,
      rental_type: "One-time Rental",
      start_date: input.startDate,
      return_date: input.returnDate,
      event_date: input.eventDate,
      price_vnd: input.priceVnd,
      second_style_name: input.secondStyleName ?? null,
      status: "In Use",
    })
    .select(
      "id, product_id, product_name, product_image, size, backup_size, rental_type, start_date, return_date, event_date, price_vnd, second_style_name, status, returned_at",
    )
    .single();

  if (error) return { ok: false, error: error.message };

  setState((s) => ({ ...s, rentals: [mapRental(data as RentalRow), ...s.rentals] }));
  return { ok: true };
}

export type SubscriptionRentalInput = {
  productId?: string;
  productName: string;
  image: string;
  size: string;
  startDate: string;
  returnDate: string;
};

export type SubscriptionRentalResult =
  | { ok: true }
  | { ok: false; reason: "NO_PLAN" | "NO_RENTALS_LEFT" | "SLOTS_FULL" | "DB_ERROR"; message?: string };

export async function addSubscriptionRental(
  input: SubscriptionRentalInput,
): Promise<SubscriptionRentalResult> {
  if (!isSupabaseConfigured) return { ok: false, reason: "DB_ERROR", message: "Supabase chưa cấu hình." };
  const uid = await requireUser();
  if (!uid) return { ok: false, reason: "DB_ERROR", message: "Bạn cần đăng nhập." };

  const sub = state.subscription;
  if (!sub) return { ok: false, reason: "NO_PLAN" };
  if (remainingRentals(state) <= 0) return { ok: false, reason: "NO_RENTALS_LEFT" };
  if (activeItemsCount(state) >= sub.maxActiveItems) return { ok: false, reason: "SLOTS_FULL" };

  const newUsed = sub.usedRentalsThisMonth + 1;

  const insertPromise = supabase
    .from("rentals")
    .insert({
      user_id: uid,
      product_id: input.productId ?? null,
      product_name: input.productName,
      product_image: input.image,
      size: input.size,
      rental_type: "Subscription",
      start_date: input.startDate,
      return_date: input.returnDate,
      status: "In Use",
    })
    .select(
      "id, product_id, product_name, product_image, size, backup_size, rental_type, start_date, return_date, event_date, price_vnd, second_style_name, status, returned_at",
    )
    .single();

  const updatePromise = supabase
    .from("subscriptions")
    .update({ used_rentals_this_month: newUsed })
    .eq("user_id", uid)
    .select("plan_id, used_rentals_this_month, reset_date, status")
    .maybeSingle();

  const [insertRes, updateRes] = await Promise.all([insertPromise, updatePromise]);

  if (insertRes.error) {
    return { ok: false, reason: "DB_ERROR", message: insertRes.error.message };
  }
  if (updateRes.error) {
    // Rollback rental insert nếu không update được counter để giữ data nhất quán.
    await supabase.from("rentals").delete().eq("id", (insertRes.data as RentalRow).id);
    return { ok: false, reason: "DB_ERROR", message: updateRes.error.message };
  }

  setState((s) => ({
    ...s,
    rentals: [mapRental(insertRes.data as RentalRow), ...s.rentals],
    subscription: mapSubscription((updateRes.data as SubscriptionRow | null) ?? null) ?? s.subscription,
  }));
  return { ok: true };
}

export async function returnItem(rentalId: string): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured) return { ok: false, error: "Supabase chưa cấu hình." };
  const uid = await requireUser();
  if (!uid) return { ok: false, error: "Bạn cần đăng nhập." };

  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("rentals")
    .update({ status: "Returned", returned_at: now, return_date: todayIso() })
    .eq("id", rentalId)
    .eq("user_id", uid)
    .select(
      "id, product_id, product_name, product_image, size, backup_size, rental_type, start_date, return_date, event_date, price_vnd, second_style_name, status, returned_at",
    )
    .single();

  if (error) return { ok: false, error: error.message };

  const updated = mapRental(data as RentalRow);
  setState((s) => ({
    ...s,
    rentals: s.rentals.map((r) => (r.id === updated.id ? updated : r)),
  }));
  return { ok: true };
}

export type AddWishlistInput = {
  productId: string;
  productName: string;
  image: string;
  availableSizes: string[];
  status?: WishlistItem["status"];
};

export async function addToWishlist(
  input: AddWishlistInput,
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured) return { ok: false, error: "Supabase chưa cấu hình." };
  const uid = await requireUser();
  if (!uid) return { ok: false, error: "Bạn cần đăng nhập." };

  const { data, error } = await supabase
    .from("wishlist")
    .upsert(
      {
        user_id: uid,
        product_id: input.productId,
        product_name: input.productName,
        product_image: input.image,
        available_sizes: input.availableSizes,
        status: input.status ?? "Available",
      },
      { onConflict: "user_id,product_id" },
    )
    .select("id, product_id, product_name, product_image, available_sizes, status")
    .single();

  if (error) return { ok: false, error: error.message };

  setState((s) => {
    const newItem = mapWishlist(data as WishlistRow);
    const exists = s.wishlist.some((w) => w.id === newItem.id);
    return {
      ...s,
      wishlist: exists
        ? s.wishlist.map((w) => (w.id === newItem.id ? newItem : w))
        : [newItem, ...s.wishlist],
    };
  });
  return { ok: true };
}

export async function removeWishlist(id: string): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured) return { ok: false, error: "Supabase chưa cấu hình." };
  const uid = await requireUser();
  if (!uid) return { ok: false, error: "Bạn cần đăng nhập." };

  const { error } = await supabase.from("wishlist").delete().eq("id", id).eq("user_id", uid);
  if (error) return { ok: false, error: error.message };

  setState((s) => ({ ...s, wishlist: s.wishlist.filter((w) => w.id !== id) }));
  return { ok: true };
}

/** Tiện ích: kiểm tra một product có trong wishlist không. */
export function isInWishlist(s: WardrobeState, productId: string): WishlistItem | undefined {
  return s.wishlist.find((w) => w.productId === productId);
}
