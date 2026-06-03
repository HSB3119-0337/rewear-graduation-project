"use client";

import { ShoppingBag } from "lucide-react";
import { cartCount, openCartDrawer, useCart } from "@/lib/cart/cartStore";

/** Nút giỏ thuê trên header — dùng trên mobile (< md). */
export function HeaderCartButton({ onOpen }: { onOpen?: () => void }) {
  const cart = useCart();
  const count = cartCount(cart);

  return (
    <button
      type="button"
      onClick={() => {
        onOpen?.();
        openCartDrawer();
      }}
      title="Giỏ thuê"
      aria-label={`Giỏ thuê, ${count} món`}
      className="relative flex size-10 items-center justify-center rounded-full text-inherit transition hover:bg-header-foreground/10"
    >
      <ShoppingBag className="size-6" strokeWidth={1.25} />
      {count > 0 && (
        <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-footer px-0.5 text-[9px] font-semibold leading-none text-foreground">
          {count > 9 ? "9+" : count}
        </span>
      )}
    </button>
  );
}
