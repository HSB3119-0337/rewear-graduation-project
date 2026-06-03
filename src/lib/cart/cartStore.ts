import { useSyncExternalStore } from "react";
import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";
import { ONE_TIME_DEPOSIT_VND } from "@/lib/checkout/types";
import { remainingRentals, type WardrobeState } from "@/lib/wardrobeStore";
import type { AddToCartInput, CartActionResult, CartCheckoutSummary, RentalCartItem } from "./types";

const GUEST_CART_KEY = "rewear_rental_cart_v1";

type CartState = {
  items: RentalCartItem[];
  drawerOpen: boolean;
  loading: boolean;
  toast: string | null;
  userId: string | null;
};

const emptyCart: CartState = {
  items: [],
  drawerOpen: false,
  loading: false,
  toast: null,
  userId: null,
};

type Listener = () => void;
const listeners = new Set<Listener>();
let state: CartState = { ...emptyCart, items: loadGuestCart() };

function emit() {
  for (const l of listeners) l();
}

function setState(updater: (s: CartState) => CartState) {
  state = updater(state);
  persistGuestIfNeeded();
  emit();
}

function subscribe(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return state;
}

function getServerSnapshot(): CartState {
  return { ...emptyCart, items: [] };
}

export function useCart() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

function loadGuestCart(): RentalCartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(GUEST_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RentalCartItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistGuestIfNeeded() {
  if (typeof window === "undefined" || state.userId) return;
  try {
    window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(state.items));
  } catch {
    // ignore
  }
}

function clearGuestCart() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(GUEST_CART_KEY);
  } catch {
    // ignore
  }
}

function itemFingerprint(item: Pick<RentalCartItem, "productId" | "selectedSize" | "eventDate" | "rentalStartDate" | "rentalReturnDate" | "rentalType">) {
  return [
    item.productId,
    item.selectedSize,
    item.eventDate ?? "",
    item.rentalStartDate ?? "",
    item.rentalReturnDate ?? "",
    item.rentalType,
  ].join("|");
}

function mapRow(row: Record<string, unknown>): RentalCartItem {
  return {
    id: String(row.id),
    productId: String(row.product_id),
    productName: String(row.product_name),
    productImage: String(row.product_image ?? ""),
    rentalType: row.rental_type as RentalCartItem["rentalType"],
    selectedSize: String(row.selected_size),
    backupSize: (row.backup_size as string | null) ?? null,
    eventDate: (row.event_date as string | null) ?? null,
    rentalStartDate: (row.rental_start_date as string | null) ?? null,
    rentalReturnDate: (row.rental_return_date as string | null) ?? null,
    price: Number(row.price) || 0,
    needsDate: Boolean(row.needs_date),
    addedAt: String(row.created_at ?? new Date().toISOString()),
  };
}

function toDbRow(userId: string, item: RentalCartItem) {
  return {
    id: item.id,
    user_id: userId,
    product_id: item.productId,
    product_name: item.productName,
    product_image: item.productImage,
    rental_type: item.rentalType,
    selected_size: item.selectedSize,
    backup_size: item.backupSize,
    event_date: item.eventDate || null,
    rental_start_date: item.rentalStartDate || null,
    rental_return_date: item.rentalReturnDate || null,
    price: item.price,
    needs_date: item.needsDate,
  };
}

function buildCartItem(input: AddToCartInput): RentalCartItem {
  const hasDates = Boolean(input.eventDate && input.rentalStartDate && input.rentalReturnDate);
  return {
    id: crypto.randomUUID(),
    productId: input.productId,
    productName: input.productName,
    productImage: input.productImage,
    rentalType: input.rentalType,
    selectedSize: input.selectedSize,
    backupSize: input.backupSize ?? null,
    eventDate: input.eventDate ?? null,
    rentalStartDate: input.rentalStartDate ?? null,
    rentalReturnDate: input.rentalReturnDate ?? null,
    price: input.price,
    needsDate: !hasDates,
    addedAt: new Date().toISOString(),
  };
}

export function cartCount(s: CartState = state): number {
  return s.items.length;
}

export function computeCartSummary(wardrobe: WardrobeState, items: RentalCartItem[] = state.items): CartCheckoutSummary {
  const sub = wardrobe.subscription;
  const remainingBefore = sub ? remainingRentals(wardrobe) : 0;
  const packageItemCount = items.filter((i) => i.rentalType === "Subscription").length;
  const oneTimeItemCount = items.filter((i) => i.rentalType === "One-time Rental").length;
  const exceedsQuota = sub != null && packageItemCount > remainingBefore;

  let estimatedTotalVnd = 0;
  let packageSlotsUsed = 0;
  for (const item of items) {
    if (item.rentalType === "Subscription" && sub) {
      if (packageSlotsUsed < remainingBefore) {
        packageSlotsUsed += 1;
      } else {
        estimatedTotalVnd += item.price + ONE_TIME_DEPOSIT_VND;
      }
    } else {
      estimatedTotalVnd += item.price + ONE_TIME_DEPOSIT_VND;
    }
  }

  const packageCovered =
    sub != null && packageItemCount > 0 && packageItemCount <= remainingBefore && oneTimeItemCount === 0;

  return {
    itemCount: items.length,
    packageItemCount,
    oneTimeItemCount,
    remainingBefore,
    remainingAfter: sub ? Math.max(0, remainingBefore - packageItemCount) : 0,
    exceedsQuota,
    estimatedTotalVnd,
    packageCovered,
    planName: sub?.planName ?? null,
  };
}

export function openCartDrawer() {
  setState((s) => ({ ...s, drawerOpen: true }));
}

export function closeCartDrawer() {
  setState((s) => ({ ...s, drawerOpen: false }));
}

export function clearCartToast() {
  setState((s) => ({ ...s, toast: null }));
}

export async function loadUserCart(userId: string) {
  if (!isSupabaseConfigured) {
    setState((s) => ({ ...s, userId, items: loadGuestCart() }));
    return;
  }

  setState((s) => ({ ...s, loading: true, userId }));
  const { data, error } = await supabase
    .from("rental_cart_items")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (error) {
    setState((s) => ({ ...s, loading: false, items: loadGuestCart() }));
    return;
  }

  setState((s) => ({
    ...s,
    loading: false,
    userId,
    items: (data ?? []).map((r) => mapRow(r as Record<string, unknown>)),
  }));
}

/** Gộp giỏ guest vào user sau đăng nhập. */
export async function mergeGuestCartIntoUser(userId: string) {
  const guest = loadGuestCart();
  if (!guest.length) {
    await loadUserCart(userId);
    return;
  }

  if (!isSupabaseConfigured) {
    setState((s) => ({ ...s, userId, items: guest }));
    return;
  }

  const existing = state.userId === userId ? state.items : [];
  const merged = [...existing];

  for (const g of guest) {
    if (!merged.some((m) => itemFingerprint(m) === itemFingerprint(g))) {
      merged.push(g);
    }
  }

  setState((s) => ({ ...s, userId, items: merged, loading: true }));

  for (const item of merged) {
    await supabase.from("rental_cart_items").upsert(toDbRow(userId, item), { onConflict: "id" });
  }

  clearGuestCart();
  await loadUserCart(userId);
}

export async function addToCart(input: AddToCartInput): Promise<CartActionResult> {
  const item = buildCartItem(input);

  if (state.items.some((x) => itemFingerprint(x) === itemFingerprint(item))) {
    return { ok: false, duplicate: true, error: "Sản phẩm đã có trong giỏ thuê" };
  }

  if (state.userId && isSupabaseConfigured) {
    const { error } = await supabase.from("rental_cart_items").insert(toDbRow(state.userId, item));
    if (error) return { ok: false, error: error.message };
  }

  setState((s) => ({
    ...s,
    items: [...s.items, item],
    toast: "Đã thêm vào giỏ thuê",
  }));

  return { ok: true, message: "Đã thêm vào giỏ thuê" };
}

export async function removeFromCart(id: string): Promise<void> {
  if (state.userId && isSupabaseConfigured) {
    await supabase.from("rental_cart_items").delete().eq("id", id).eq("user_id", state.userId);
  }
  setState((s) => ({ ...s, items: s.items.filter((i) => i.id !== id) }));
}

export async function updateCartItem(
  id: string,
  patch: Partial<Omit<RentalCartItem, "id" | "productId">>,
): Promise<void> {
  const next = state.items.map((i) => {
    if (i.id !== id) return i;
    const merged = { ...i, ...patch };
    const hasDates = Boolean(merged.eventDate && merged.rentalStartDate && merged.rentalReturnDate);
    return { ...merged, needsDate: !hasDates };
  });

  const updated = next.find((i) => i.id === id);
  if (updated && state.userId && isSupabaseConfigured) {
    await supabase
      .from("rental_cart_items")
      .update({
        rental_type: updated.rentalType,
        selected_size: updated.selectedSize,
        backup_size: updated.backupSize,
        event_date: updated.eventDate,
        rental_start_date: updated.rentalStartDate,
        rental_return_date: updated.rentalReturnDate,
        price: updated.price,
        needs_date: updated.needsDate,
      })
      .eq("id", id)
      .eq("user_id", state.userId);
  }

  setState((s) => ({ ...s, items: next }));
}

export async function clearCart(): Promise<void> {
  if (state.userId && isSupabaseConfigured) {
    await supabase.from("rental_cart_items").delete().eq("user_id", state.userId);
  }
  clearGuestCart();
  setState((s) => ({ ...s, items: [] }));
}

export type CartValidationResult = {
  valid: boolean;
  reason: "EMPTY_CART" | "MISSING_SIZE" | "MISSING_DATE" | null;
  message: string | null;
};

export function validateCartForCheckout(items: RentalCartItem[] = state.items): CartValidationResult {
  if (!items.length) {
    return { valid: false, reason: "EMPTY_CART", message: "Giỏ thuê đang trống." };
  }
  const missingSize = items.find((i) => !i.selectedSize);
  if (missingSize) {
    return { valid: false, reason: "MISSING_SIZE", message: "Mỗi món cần chọn size trước khi thanh toán." };
  }
  const missingDate = items.find((i) => i.needsDate);
  if (missingDate) {
    return {
      valid: false,
      reason: "MISSING_DATE",
      message: `「${missingDate.productName}」cần chọn ngày thuê / trả trước khi thanh toán.`,
    };
  }
  return { valid: true, reason: null, message: null };
}

export function resetCartOnLogout() {
  const guest = state.userId ? [] : state.items;
  setState(() => ({
    ...emptyCart,
    items: guest.length ? guest : loadGuestCart(),
    userId: null,
  }));
}

if (typeof window !== "undefined") {
  supabase.auth.onAuthStateChange((event, session) => {
    const uid = session?.user?.id ?? null;
    if (event === "SIGNED_IN" && uid) {
      void mergeGuestCartIntoUser(uid);
    } else if (event === "SIGNED_OUT") {
      resetCartOnLogout();
    } else if (uid && !state.userId) {
      void loadUserCart(uid);
    }
  });

  supabase.auth.getSession().then(({ data }) => {
    const uid = data.session?.user?.id;
    if (uid) void loadUserCart(uid);
  });
}
