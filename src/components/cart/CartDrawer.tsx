"use client";

import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { FulfillmentSelector } from "@/components/checkout/FulfillmentSelector";
import {
  clearCartToast,
  closeCartDrawer,
  computeCartSummary,
  useCart,
  validateCartForCheckout,
} from "@/lib/cart/cartStore";
import { validateFulfillment } from "@/lib/fulfillment/fulfillmentStore";
import { useAuth } from "@/lib/authContext";
import { remainingRentals, useWardrobe } from "@/lib/wardrobeStore";
import { CartItemCard } from "./CartItemCard";
import { CartSummary } from "./CartSummary";
import type { RentalCartItem } from "@/lib/cart/types";

function formatResetDate(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

function isIncludedInPackage(
  item: RentalCartItem,
  items: RentalCartItem[],
  remainingBefore: number,
): boolean {
  if (item.rentalType !== "Subscription" || remainingBefore <= 0) return false;
  const packageItems = items.filter((i) => i.rentalType === "Subscription");
  const idx = packageItems.findIndex((i) => i.id === item.id);
  return idx >= 0 && idx < remainingBefore;
}

export function CartDrawer() {
  const cart = useCart();
  const wardrobe = useWardrobe();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const summary = useMemo(() => computeCartSummary(wardrobe, cart.items), [wardrobe, cart.items]);
  const sub = wardrobe.subscription;
  const remaining = sub ? remainingRentals(wardrobe) : 0;

  useEffect(() => {
    if (!cart.toast) return;
    const t = window.setTimeout(() => clearCartToast(), 2800);
    return () => window.clearTimeout(t);
  }, [cart.toast]);

  function handleCheckout() {
    const cartVal = validateCartForCheckout(cart.items);
    if (!cartVal.valid) {
      setCheckoutError(cartVal.message);
      return;
    }
    const fulfillErr = validateFulfillment();
    if (fulfillErr) {
      setCheckoutError(fulfillErr);
      return;
    }
    setCheckoutError(null);
    closeCartDrawer();
    if (!user) {
      void navigate({ to: "/login", search: { redirect: "/cart/checkout" } });
      return;
    }
    void navigate({ to: "/cart/checkout" });
  }

  return (
    <Sheet open={cart.drawerOpen} onOpenChange={(open) => !open && closeCartDrawer()}>
      <SheetContent
        side="left"
        className="flex w-full max-w-[100vw] flex-col border-r border-border bg-background p-0 sm:max-w-[420px]"
      >
        <SheetHeader className="border-b border-border px-6 py-5 text-left">
          <p className="tracking-luxe text-xs text-sage-foreground">DCHIC</p>
          <SheetTitle className="font-display text-2xl font-normal">Giỏ thuê DCHIC</SheetTitle>
          <SheetDescription className="sr-only">Danh sách món đang chọn thuê</SheetDescription>
          {sub ? (
            <dl className="mt-4 grid gap-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Gói</dt>
                <dd>{sub.planName}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Còn lại</dt>
                <dd>{remaining} lượt</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Đã dùng tháng này</dt>
                <dd>{sub.usedRentalsThisMonth}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Reset</dt>
                <dd>{formatResetDate(sub.resetDate)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Trạng thái</dt>
                <dd>{sub.status}</dd>
              </div>
            </dl>
          ) : (
            <p className="mt-3 text-xs text-muted-foreground">Chưa có gói · Thuê lẻ</p>
          )}
          {cart.toast && (
            <p className="mt-3 border border-sage-foreground/30 bg-sage/40 px-3 py-2 text-xs text-sage-foreground">
              {cart.toast}
            </p>
          )}
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-4 py-4">
          {cart.items.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted-foreground">Giỏ thuê đang trống</p>
          ) : (
            <ul className="space-y-3">
              {cart.items.map((item) => (
                <li key={item.id}>
                  <CartItemCard
                    item={item}
                    hidePrice
                    includedInPackage={isIncludedInPackage(item, cart.items, summary.remainingBefore)}
                  />
                </li>
              ))}
            </ul>
          )}

          {cart.items.length > 0 && (
            <div className="mt-6">
              <FulfillmentSelector compact />
            </div>
          )}
        </div>

        <div className="border-t border-border bg-background px-4 pb-safe pt-4">
          {cart.items.length > 0 && <CartSummary summary={summary} />}

          <div className="mt-3 flex flex-col gap-2">
            {cart.items.length > 0 && (
              <>
                {checkoutError && (
                  <p className="rounded border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                    {checkoutError}
                  </p>
                )}
                <button
                  type="button"
                  onClick={handleCheckout}
                  className="tracking-luxe w-full rounded-full bg-foreground py-3 text-sm text-background transition hover:bg-foreground/85"
                >
                  {user ? "Thanh toán →" : "Đăng nhập để thanh toán"}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => closeCartDrawer()}
              className="tracking-luxe w-full rounded-full border border-border py-2.5 text-sm hover:border-foreground"
            >
              {cart.items.length > 0 ? "Tiếp tục mua sắm" : "Đóng"}
            </button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
