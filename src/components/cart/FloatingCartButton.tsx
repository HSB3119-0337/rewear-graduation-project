"use client";

import { ShoppingBag } from "lucide-react";
import { cartCount, openCartDrawer, useCart } from "@/lib/cart/cartStore";
import { remainingRentals, useWardrobe } from "@/lib/wardrobeStore";

export function FloatingCartButton() {
  const cart = useCart();
  const wardrobe = useWardrobe();
  const count = cartCount(cart);
  const sub = wardrobe.subscription;
  const remaining = sub ? remainingRentals(wardrobe) : null;
  const planShort = sub?.planName?.replace(" Plan", "") ?? null;

  return (
    <button
      type="button"
      onClick={() => openCartDrawer()}
      title="Giỏ thuê"
      aria-label={`Giỏ thuê, ${count} món`}
      className="group fixed left-3 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-center gap-2 border border-border/80 bg-background/95 px-3 py-4 shadow-sm backdrop-blur-sm transition hover:border-foreground/50 hover:shadow-md md:flex sm:left-5"
    >
      <span className="relative flex h-14 w-14 items-center justify-center rounded-full border border-border bg-cream/50 transition group-hover:border-foreground/40">
        <ShoppingBag className="h-7 w-7 text-foreground/90" strokeWidth={1.15} />
        {count > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-background bg-foreground px-1 text-[10px] font-semibold text-background">
            {count > 9 ? "9+" : count}
          </span>
        )}
      </span>
      <span className="tracking-luxe max-w-[5rem] text-center text-[10px] leading-tight text-muted-foreground opacity-0 transition group-hover:opacity-100">
        Giỏ thuê
      </span>
      <div className="tracking-luxe text-center text-[10px] leading-tight text-foreground/80">
        {planShort ? (
          <>
            <div className="font-medium">{planShort}</div>
            <span className="text-muted-foreground">{remaining} lượt</span>
          </>
        ) : (
          <>
            <div>Chưa có gói</div>
            <div className="text-muted-foreground">Thuê lẻ</div>
          </>
        )}
      </div>
    </button>
  );
}
