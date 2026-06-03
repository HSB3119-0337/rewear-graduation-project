import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { AuthGuard } from "@/components/AuthGuard";
import { useAuth } from "@/lib/authContext";
import {
  clearCart,
  computeCartSummary,
  useCart,
  validateCartForCheckout,
} from "@/lib/cart/cartStore";
import { refreshWardrobe, remainingRentals, useWardrobe } from "@/lib/wardrobeStore";
import { formatVnd } from "@/lib/data";
import { CCCDVerificationStep, loadCccdForUser } from "@/components/checkout/CCCDVerificationStep";
import { PaymentStep } from "@/components/checkout/PaymentStep";
import { CheckoutSuccess } from "@/components/checkout/CheckoutSuccess";
import { CccdStatusBanner } from "@/components/checkout/CccdStatusBanner";
import { canProceedWithCccd, type CccdVerification } from "@/lib/cccd/cccdService";
import { completeMultiCartCheckout } from "@/lib/checkout/checkoutService";
import type { MultiCartCheckoutSuccess } from "@/lib/checkout/types";
import { ONE_TIME_DEPOSIT_VND } from "@/lib/checkout/types";
import { CartItemCard } from "@/components/cart/CartItemCard";
import { CartSummary } from "@/components/cart/CartSummary";
import { FulfillmentSelector } from "@/components/checkout/FulfillmentSelector";
import { toFulfillmentPayload, validateFulfillment } from "@/lib/fulfillment/fulfillmentStore";
import type { RentalCartItem } from "@/lib/cart/types";

export const Route = createFileRoute("/cart/checkout")({
  head: () => ({ meta: [{ title: "Thanh toán giỏ thuê — REWEAR" }] }),
  component: CartCheckoutPage,
});

type Step = "review" | "cccd" | "payment" | "success";

function CartCheckoutPage() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <AuthGuard>
        <CartCheckoutBody />
      </AuthGuard>
      <SiteFooter />
    </div>
  );
}

function CartCheckoutBody() {
  const { user } = useAuth();
  const cart = useCart();
  const wardrobe = useWardrobe();
  const [step, setStep] = useState<Step>("review");
  const [cccd, setCccd] = useState<CccdVerification | null>(null);
  const [success, setSuccess] = useState<MultiCartCheckoutSuccess | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const summary = useMemo(() => computeCartSummary(wardrobe, cart.items), [wardrobe, cart.items]);
  const sub = wardrobe.subscription;
  const remainingBefore = sub ? remainingRentals(wardrobe) : 0;

  const packageItems = cart.items.filter((i) => i.rentalType === "Subscription");
  const includedIds = useMemo(() => {
    const set = new Set<string>();
    packageItems.forEach((item, idx) => {
      if (idx < remainingBefore) set.add(item.id);
    });
    return set;
  }, [packageItems, remainingBefore]);

  useEffect(() => {
    if (user?.id) void loadCccdForUser(user.id).then(setCccd);
  }, [user?.id]);

  const cccdGate = canProceedWithCccd(cccd);
  const needsCccdForm = !cccdGate.canProceed;

  if (step === "success" && success) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-14">
        <CheckoutSuccess
          title="Đơn thuê đã được tạo thành công"
          orderId={success.orderId}
          itemCount={success.itemCount}
          paymentStatus={success.paymentStatus}
          cccdVerificationStatus={success.cccdVerificationStatus}
          paymentMethod={success.paymentMethod}
          totalVnd={success.totalPriceVnd}
          remainingRentalsAfter={success.remainingRentalsAfter}
        />
      </div>
    );
  }

  if (!cart.items.length) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-14 text-center">
        <h1 className="font-display text-3xl">Giỏ thuê đang trống</h1>
        <Link to="/catalog" className="tracking-luxe mt-6 inline-block border-b border-foreground pb-1">
          Xem tủ đồ
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-14">
      <Link
        to="/catalog"
        className="tracking-luxe text-xs text-muted-foreground hover:text-foreground"
      >
        ← Quay lại
      </Link>
      <span className="tracking-luxe mt-6 block text-sage-foreground">Giỏ thuê DCHIC</span>
      <h1 className="mt-2 font-display text-4xl">Xác nhận đơn thuê</h1>
      <p className="mt-2 text-sm text-muted-foreground">{cart.items.length} món đã chọn</p>

      {step === "review" && (
        <section className="mt-10 space-y-6">
          <ul className="space-y-3">
            {cart.items.map((item) => (
              <li key={item.id}>
                <CartItemCard item={item} hidePrice includedInPackage={includedIds.has(item.id)} />
              </li>
            ))}
          </ul>

          <CartSummary summary={summary} />

          <FulfillmentSelector />

          {sub && (
            <div className="border border-border bg-cream/30 p-4 text-sm">
              <p className="tracking-luxe text-xs text-sage-foreground">Quota gói</p>
              <p className="mt-2">
                Gói <b>{sub.planName}</b> · Còn <b>{summary.remainingBefore}</b> lượt trước checkout
              </p>
              <p className="mt-1 text-muted-foreground">
                Sau checkout: <b>{summary.remainingAfter}</b> lượt
              </p>
            </div>
          )}

          {cccd && (
            <div>
              <CccdStatusBanner verification={cccd} />
            </div>
          )}

          {reviewError && <p className="text-sm text-destructive">{reviewError}</p>}

          <div className="flex flex-wrap gap-3 border-t border-border pt-6">
            <Link
              to="/catalog"
              className="tracking-luxe rounded-full border border-border px-5 py-2.5 text-sm"
            >
              Quay lại
            </Link>
            <button
              type="button"
              onClick={() => {
                const cartVal = validateCartForCheckout(cart.items);
                if (!cartVal.valid) {
                  setReviewError(cartVal.message);
                  return;
                }
                const fulfillErr = validateFulfillment();
                if (fulfillErr) {
                  setReviewError(fulfillErr);
                  return;
                }
                setReviewError(null);
                setStep(needsCccdForm ? "cccd" : "payment");
              }}
              className="tracking-luxe rounded-full bg-foreground px-6 py-2.5 text-sm text-background"
            >
              Tiếp tục thanh toán
            </button>
          </div>
        </section>
      )}

      {step === "cccd" && user && (
        <section className="mt-10 border border-border bg-background p-6 sm:p-8">
          <h2 className="mb-6 font-display text-2xl">Xác minh CCCD</h2>
          <CCCDVerificationStep
            userId={user.id}
            initialVerification={cccd}
            onVerified={(v) => {
              setCccd(v);
              setStep("payment");
            }}
            onBack={() => setStep("review")}
          />
        </section>
      )}

      {step === "payment" && user && cccd && (
        <section className="mt-10 border border-border bg-background p-6 sm:p-8">
          <PaymentStep
            summary={{
              rentalType: `Giỏ thuê · ${cart.items.length} món`,
              rentAmountVnd: Math.max(0, summary.estimatedTotalVnd - cart.items.filter((i) => !includedIds.has(i.id)).length * ONE_TIME_DEPOSIT_VND),
              depositVnd: cart.items.filter((i) => !includedIds.has(i.id)).length * ONE_TIME_DEPOSIT_VND,
              totalVnd: summary.estimatedTotalVnd,
            }}
            confirmLabel="Xác nhận thuê"
            onBack={() => setStep(needsCccdForm ? "cccd" : "review")}
            onConfirm={async (method) => {
              const checkoutItems = cart.items.map((item) => ({
                productId: item.productId,
                productName: item.productName,
                productImage: item.productImage,
                rentalType: item.rentalType,
                selectedSize: item.selectedSize,
                backupSize: item.backupSize,
                eventDate: item.eventDate!,
                rentalStartDate: item.rentalStartDate!,
                rentalReturnDate: item.rentalReturnDate!,
                price: item.price,
              }));

              const result = await completeMultiCartCheckout(
                user.id,
                checkoutItems,
                method,
                cccd.id,
                cccd.verificationStatus,
                {
                  hasSubscription: Boolean(sub),
                  remainingBefore,
                  packageItemCount: summary.packageItemCount,
                  fulfillment: toFulfillmentPayload(),
                },
              );
              if (!result.ok) throw new Error(result.error);
              await clearCart();
              await refreshWardrobe();
              setSuccess(result.data);
              setStep("success");
            }}
          />
        </section>
      )}
    </div>
  );
}
