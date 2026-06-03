import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";
import { getPlan, type PlanId } from "@/lib/wardrobeStore";
import type {
  CheckoutSuccessInfo,
  MultiCartCheckoutItem,
  MultiCartCheckoutOptions,
  MultiCartCheckoutSuccess,
  OneTimeCheckoutPayload,
  PaymentMethod,
  PaymentStatus,
} from "./types";
import { ONE_TIME_DEPOSIT_VND } from "./types";

export type { CheckoutSuccessInfo };

function defaultResetDate(): string {
  const d = new Date();
  const next = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  return next.toISOString().slice(0, 10);
}

/**
 * Hoàn tất thuê lẻ sau CCCD + chọn phương thức thanh toán.
 * MVP: mock thanh toán thành công (payment_status = paid).
 */
export async function completeOneTimeCheckout(
  userId: string,
  payload: OneTimeCheckoutPayload,
): Promise<{ ok: true; data: CheckoutSuccessInfo } | { ok: false; error: string }> {
  if (!isSupabaseConfigured) {
    return { ok: false, error: "Supabase chưa được cấu hình." };
  }

  const paymentStatus: PaymentStatus = "paid";

  const { data, error } = await supabase
    .from("rentals")
    .insert({
      user_id: userId,
      product_id: payload.productId,
      product_name: payload.productName,
      product_image: payload.image,
      size: payload.primarySize,
      backup_size: payload.backupSize,
      rental_type: "One-time Rental",
      start_date: payload.startDate,
      return_date: payload.returnDate,
      event_date: payload.eventDate,
      price_vnd: payload.totalPriceVnd,
      second_style_name: payload.secondStyleName,
      status: "In Use",
      payment_method: payload.paymentMethod,
      payment_status: paymentStatus,
      cccd_verification_id: payload.cccdVerificationId,
      cccd_verification_status: payload.cccdVerificationStatus,
      order_status: "confirmed",
      deposit_vnd: payload.depositVnd,
      delivery_method: payload.fulfillment.deliveryMethod,
      delivery_address: payload.fulfillment.deliveryAddress,
      station_id: payload.fulfillment.stationId,
      station_name: payload.fulfillment.stationName,
    })
    .select("id")
    .single();

  if (error) return { ok: false, error: error.message };

  return {
    ok: true,
    data: {
      rentalId: data.id as string,
      paymentStatus,
      cccdVerificationStatus: payload.cccdVerificationStatus,
      paymentMethod: payload.paymentMethod,
      totalPriceVnd: payload.totalPriceVnd,
    },
  };
}

export type PackageCheckoutPayload = {
  planId: PlanId;
  paymentMethod: PaymentMethod;
  cccdVerificationId: string | null;
  cccdVerificationStatus: string | null;
  isRenewal: boolean;
  deliveryAddress?: string;
};

export type PackageCheckoutSuccess = {
  paymentId: string;
  planName: string;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  cccdVerificationStatus: string | null;
  nextResetDate: string;
};

/**
 * Mua / nâng cấp / gia hạn gói sau thanh toán.
 */
export async function completePackageCheckout(
  userId: string,
  payload: PackageCheckoutPayload,
): Promise<{ ok: true; data: PackageCheckoutSuccess } | { ok: false; error: string }> {
  if (!isSupabaseConfigured) {
    return { ok: false, error: "Supabase chưa được cấu hình." };
  }

  const plan = getPlan(payload.planId);
  const paymentStatus: PaymentStatus = "paid";
  const startDate = new Date().toISOString().slice(0, 10);
  const nextReset = defaultResetDate();

  const { data: payRow, error: payErr } = await supabase
    .from("subscription_payments")
    .insert({
      user_id: userId,
      plan_id: plan.id,
      plan_name: plan.name,
      monthly_limit: plan.monthlyRentalLimit,
      price_vnd: plan.priceVnd,
      billing_cycle: "monthly",
      start_date: startDate,
      next_reset_date: nextReset,
      subscription_status: "active",
      payment_method: payload.paymentMethod,
      payment_status: paymentStatus,
      cccd_verification_id: payload.cccdVerificationId,
      cccd_verification_status: payload.cccdVerificationStatus,
    })
    .select("id")
    .single();

  if (payErr) return { ok: false, error: payErr.message };

  const { data: existingSub } = await supabase
    .from("subscriptions")
    .select("plan_id, used_rentals_this_month")
    .eq("user_id", userId)
    .maybeSingle();

  let usedThisMonth = 0;
  if (
    existingSub &&
    existingSub.plan_id === plan.id &&
    payload.isRenewal
  ) {
    usedThisMonth = existingSub.used_rentals_this_month ?? 0;
  }

  const { error: subErr } = await supabase.from("subscriptions").upsert(
    {
      user_id: userId,
      plan_id: plan.id,
      used_rentals_this_month: usedThisMonth,
      reset_date: nextReset,
      status: "Active",
    },
    { onConflict: "user_id" },
  );

  if (subErr) return { ok: false, error: subErr.message };

  // Lưu địa chỉ giao nhận vào profiles (best-effort, không chặn checkout nếu lỗi)
  if (payload.deliveryAddress) {
    await supabase
      .from("profiles")
      .update({ delivery_address: payload.deliveryAddress })
      .eq("id", userId);
  }

  return {
    ok: true,
    data: {
      paymentId: payRow.id as string,
      planName: plan.name,
      paymentStatus,
      paymentMethod: payload.paymentMethod,
      cccdVerificationStatus: payload.cccdVerificationStatus,
      nextResetDate: nextReset,
    },
  };
}

/**
 * Thanh toán giỏ thuê nhiều món — tạo rental từng item, trừ quota gói nếu có.
 */
export async function completeMultiCartCheckout(
  userId: string,
  items: MultiCartCheckoutItem[],
  paymentMethod: PaymentMethod,
  cccdVerificationId: string,
  cccdVerificationStatus: string,
  options: MultiCartCheckoutOptions,
): Promise<{ ok: true; data: MultiCartCheckoutSuccess } | { ok: false; error: string }> {
  if (!isSupabaseConfigured) {
    return { ok: false, error: "Supabase chưa được cấu hình." };
  }
  if (!items.length) return { ok: false, error: "Giỏ thuê trống." };

  const paymentStatus: PaymentStatus = "paid";
  const orderId = crypto.randomUUID();
  const rentalIds: string[] = [];
  let totalPriceVnd = 0;
  let packageSlotsUsed = 0;

  for (const item of items) {
    let itemTotal = item.price + ONE_TIME_DEPOSIT_VND;
    const usePackage =
      options.hasSubscription &&
      item.rentalType === "Subscription" &&
      packageSlotsUsed < options.remainingBefore;

    if (usePackage) {
      packageSlotsUsed += 1;
      itemTotal = 0;
    }

    totalPriceVnd += itemTotal;

    const { data, error } = await supabase
      .from("rentals")
      .insert({
        user_id: userId,
        product_id: item.productId,
        product_name: item.productName,
        product_image: item.productImage,
        size: item.selectedSize,
        backup_size: item.backupSize,
        rental_type: usePackage ? "Subscription" : "One-time Rental",
        start_date: item.rentalStartDate,
        return_date: item.rentalReturnDate,
        event_date: item.eventDate,
        price_vnd: itemTotal,
        status: "In Use",
        payment_method: paymentMethod,
        payment_status: paymentStatus,
        cccd_verification_id: cccdVerificationId,
        cccd_verification_status: cccdVerificationStatus,
        order_status: "confirmed",
        deposit_vnd: usePackage ? 0 : ONE_TIME_DEPOSIT_VND,
        delivery_method: options.fulfillment.deliveryMethod,
        delivery_address: options.fulfillment.deliveryAddress,
        station_id: options.fulfillment.stationId,
        station_name: options.fulfillment.stationName,
      })
      .select("id")
      .single();

    if (error) return { ok: false, error: error.message };
    rentalIds.push(data.id as string);
  }

  if (options.hasSubscription && packageSlotsUsed > 0) {
    const { data: sub } = await supabase
      .from("subscriptions")
      .select("used_rentals_this_month")
      .eq("user_id", userId)
      .maybeSingle();

    const used = (sub?.used_rentals_this_month ?? 0) + packageSlotsUsed;
    await supabase
      .from("subscriptions")
      .update({ used_rentals_this_month: used })
      .eq("user_id", userId);
  }

  const remainingAfter = options.hasSubscription
    ? Math.max(0, options.remainingBefore - packageSlotsUsed)
    : null;

  return {
    ok: true,
    data: {
      orderId,
      rentalIds,
      itemCount: items.length,
      paymentStatus,
      cccdVerificationStatus,
      paymentMethod,
      totalPriceVnd,
      remainingRentalsAfter: remainingAfter,
    },
  };
}
