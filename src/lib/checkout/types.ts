export type PaymentMethod = "bank_transfer" | "ewallet" | "pickup" | "card_placeholder";

export type PaymentStatus = "pending" | "paid" | "failed";

export type OrderStatus = "pending" | "confirmed" | "cancelled";

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  bank_transfer: "Chuyển khoản ngân hàng",
  ewallet: "Ví điện tử / QR",
  pickup: "Thanh toán khi nhận đồ tại Station",
  card_placeholder: "Thẻ (sắp có — chưa tích hợp cổng)",
};

/** Tiền cọc thuê lẻ — có thể chỉnh sau. */
export const ONE_TIME_DEPOSIT_VND = 200_000;

import type { FulfillmentPayload } from "@/lib/fulfillment/types";

export type OneTimeCheckoutPayload = {
  productId: string;
  productName: string;
  image: string;
  eventDate: string;
  startDate: string;
  returnDate: string;
  primarySize: string;
  backupSize: string | null;
  secondStyleName: string | null;
  rentPriceVnd: number;
  depositVnd: number;
  totalPriceVnd: number;
  paymentMethod: PaymentMethod;
  cccdVerificationId: string;
  cccdVerificationStatus: string;
  fulfillment: FulfillmentPayload;
};

export type CheckoutSuccessInfo = {
  rentalId: string;
  paymentStatus: PaymentStatus;
  cccdVerificationStatus: string;
  paymentMethod: PaymentMethod;
  totalPriceVnd: number;
};

export type MultiCartCheckoutOptions = {
  hasSubscription: boolean;
  remainingBefore: number;
  packageItemCount: number;
  fulfillment: FulfillmentPayload;
};

export type MultiCartCheckoutItem = {
  productId: string;
  productName: string;
  productImage: string;
  rentalType: "One-time Rental" | "Subscription";
  selectedSize: string;
  backupSize: string | null;
  eventDate: string;
  rentalStartDate: string;
  rentalReturnDate: string;
  price: number;
};

export type MultiCartCheckoutSuccess = {
  orderId: string;
  rentalIds: string[];
  itemCount: number;
  paymentStatus: PaymentStatus;
  cccdVerificationStatus: string;
  paymentMethod: PaymentMethod;
  totalPriceVnd: number;
  remainingRentalsAfter: number | null;
};
