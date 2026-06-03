"use client";

import { FloatingCartButton } from "./FloatingCartButton";
import { CartDrawer } from "./CartDrawer";

/** Giỏ thuê nổi — mount một lần ở root layout. */
export function RentalCartShell() {
  return (
    <>
      <FloatingCartButton />
      <CartDrawer />
    </>
  );
}
