import type { RentalType } from "@/lib/wardrobeStore";

export type CartRentalType = RentalType;

export type RentalCartItem = {
  id: string;
  productId: string;
  productName: string;
  productImage: string;
  rentalType: CartRentalType;
  selectedSize: string;
  backupSize: string | null;
  eventDate: string | null;
  rentalStartDate: string | null;
  rentalReturnDate: string | null;
  price: number;
  needsDate: boolean;
  addedAt: string;
};

export type AddToCartInput = {
  productId: string;
  productName: string;
  productImage: string;
  rentalType: CartRentalType;
  selectedSize: string;
  backupSize?: string | null;
  eventDate?: string | null;
  rentalStartDate?: string | null;
  rentalReturnDate?: string | null;
  price: number;
};

export type CartActionResult =
  | { ok: true; message?: string }
  | { ok: false; duplicate?: boolean; error?: string };

export type CartCheckoutSummary = {
  itemCount: number;
  packageItemCount: number;
  oneTimeItemCount: number;
  remainingBefore: number;
  remainingAfter: number;
  exceedsQuota: boolean;
  estimatedTotalVnd: number;
  packageCovered: boolean;
  planName: string | null;
};
