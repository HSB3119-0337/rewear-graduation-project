"use client";

import { useState } from "react";
import { useWardrobe } from "@/lib/wardrobeStore";
import { addToCart, openCartDrawer } from "@/lib/cart/cartStore";
import type { Product } from "@/lib/data";

type Props = {
  product: Product;
  selectedSize?: string;
  rentalType?: "One-time Rental" | "Subscription";
  variant?: "primary" | "outline" | "compact";
  fullWidth?: boolean;
  className?: string;
};

export function AddToCartButton({
  product,
  selectedSize,
  rentalType: rentalTypeProp,
  variant = "outline",
  fullWidth = false,
  className = "",
}: Props) {
  const wardrobe = useWardrobe();
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const rentalType =
    rentalTypeProp ??
    (wardrobe.subscription?.status === "Active" ? "Subscription" : "One-time Rental");

  const size = selectedSize ?? product.sizes[0] ?? "M";

  const handleAdd = async () => {
    setMessage(null);
    setBusy(true);
    const result = await addToCart({
      productId: product.id,
      productName: product.name,
      productImage: product.image,
      rentalType,
      selectedSize: size,
      price: product.rentPrice,
    });
    setBusy(false);
    if (!result.ok) {
      setMessage(result.error ?? "Không thêm được vào giỏ");
      return;
    }
    setMessage(result.message ?? "Đã thêm vào giỏ thuê");
    openCartDrawer();
  };

  const base =
    variant === "primary"
      ? "tracking-luxe rounded-full bg-foreground px-4 py-2 text-[11px] text-background transition hover:bg-foreground/85"
      : variant === "compact"
        ? "tracking-luxe text-[10px] underline underline-offset-4"
        : "tracking-luxe rounded-full border border-border px-4 py-2 text-[11px] transition hover:border-foreground";

  return (
    <div className={className}>
      <button
        type="button"
        disabled={busy}
        onClick={() => void handleAdd()}
        className={`${base} disabled:opacity-50 ${fullWidth ? "block w-full rounded-full py-4 text-center" : ""}`}
      >
        {busy ? "..." : "Thêm vào giỏ thuê"}
      </button>
      {message && (
        <p className={`mt-1 text-[10px] ${message.includes("đã có") ? "text-muted-foreground" : "text-sage-foreground"}`}>
          {message}
        </p>
      )}
    </div>
  );
}
