import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { AuthGuard } from "@/components/AuthGuard";
import { useAuth } from "@/lib/authContext";
import { getPlan, refreshWardrobe, useWardrobe, type PlanId } from "@/lib/wardrobeStore";
import { formatVnd } from "@/lib/data";
import { CCCDVerificationStep, loadCccdForUser } from "@/components/checkout/CCCDVerificationStep";
import { PaymentStep } from "@/components/checkout/PaymentStep";
import { CheckoutSuccess } from "@/components/checkout/CheckoutSuccess";
import { CccdStatusBanner } from "@/components/checkout/CccdStatusBanner";
import { canProceedWithCccd, type CccdVerification } from "@/lib/cccd/cccdService";
import { completePackageCheckout } from "@/lib/checkout/checkoutService";
import type { PackageCheckoutSuccess } from "@/lib/checkout/checkoutService";

export const Route = createFileRoute("/plans/checkout/$planId")({
  component: PackageCheckoutPage,
});

/** Only "go" (REWEAR Go) and "premium" (REWEAR Pro) are open for new purchases. */
const VALID_PLANS = new Set<PlanId>(["go", "premium"]);

const STEPS = ["Tóm tắt", "CCCD", "Thanh toán"] as const;
type Step = "review" | "cccd" | "payment" | "success";
const STEP_ORDER: Step[] = ["review", "cccd", "payment", "success"];

function stepIndex(s: Step) {
  return STEP_ORDER.indexOf(s);
}

function PackageCheckoutPage() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <AuthGuard>
        <PackageCheckoutBody />
      </AuthGuard>
      <SiteFooter />
    </div>
  );
}

function PackageCheckoutBody() {
  const { planId } = Route.useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const wardrobe = useWardrobe();

  // /plans/checkout/pro is no longer a valid checkout route.
  if (!VALID_PLANS.has(planId as PlanId)) {
    return (
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <span className="tracking-luxe text-sage-foreground">Không khả dụng</span>
        <h1 className="mt-4 font-display text-4xl">Gói này không còn bán.</h1>
        <p className="mt-4 text-sm text-muted-foreground">
          Vui lòng chọn gói <strong>REWEAR Go</strong> hoặc <strong>REWEAR Pro</strong> để tiếp tục.
        </p>
        <Link
          to="/plans"
          className="tracking-luxe mt-8 inline-block rounded-full bg-foreground px-6 py-3 text-sm text-background hover:bg-foreground/85"
        >
          Xem gói thuê →
        </Link>
      </div>
    );
  }

  const plan = getPlan(planId as PlanId);
  const current = wardrobe.subscription;
  const isRenewal = current?.planId === plan.id;
  const isUpgrade = current != null && current.planId !== plan.id;

  const ctaLabel = !current ? "Mua gói" : isRenewal ? "Gia hạn gói" : "Nâng cấp gói";

  const [step, setStep] = useState<Step>("review");
  const [cccd, setCccd] = useState<CccdVerification | null>(null);
  const [success, setSuccess] = useState<PackageCheckoutSuccess | null>(null);
  const [deliveryAddress, setDeliveryAddress] = useState("");

  useEffect(() => {
    if (user?.id) void loadCccdForUser(user.id).then(setCccd);
  }, [user?.id]);

  const cccdGate = canProceedWithCccd(cccd);
  const needsCccdForm = !cccdGate.canProceed;

  const nextReset = useMemo(() => {
    const d = new Date();
    const n = new Date(d.getFullYear(), d.getMonth() + 1, 1);
    return n.toISOString().slice(0, 10);
  }, []);

  const currentStepIndex = Math.min(stepIndex(step), STEPS.length - 1);

  if (step === "success" && success) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-14">
        <CheckoutSuccess
          title="Gói thuê đã được kích hoạt"
          paymentId={success.paymentId}
          paymentStatus={success.paymentStatus}
          cccdVerificationStatus={success.cccdVerificationStatus ?? "—"}
          paymentMethod={success.paymentMethod}
          totalVnd={plan.priceVnd}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-14">
      <Link to="/plans" className="tracking-luxe text-xs text-muted-foreground hover:text-foreground">
        ← Quay lại gói thuê
      </Link>

      <span className="tracking-luxe mt-6 block text-sage-foreground">Thanh toán gói</span>
      <h1 className="mt-2 font-display text-4xl">{ctaLabel}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{plan.name} · {formatVnd(plan.priceVnd)} / tháng</p>

      {/* Step indicator */}
      <div className="mt-8 flex items-center gap-0">
        {STEPS.map((label, i) => {
          const done = i < currentStepIndex;
          const active = i === currentStepIndex;
          return (
            <div key={label} className="flex flex-1 items-center">
              <div className="flex flex-col items-center">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full border text-xs font-medium transition ${
                    done
                      ? "border-foreground bg-foreground text-background"
                      : active
                        ? "border-foreground bg-background text-foreground"
                        : "border-border bg-background text-muted-foreground"
                  }`}
                >
                  {done ? "✓" : i + 1}
                </span>
                <span className={`tracking-luxe mt-1 text-[10px] ${active ? "text-foreground" : "text-muted-foreground"}`}>
                  {label}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={`mx-2 h-px flex-1 transition ${done ? "bg-foreground" : "bg-border"}`} />
              )}
            </div>
          );
        })}
      </div>

      {/* Step: Review */}
      {step === "review" && (
        <section className="mt-10 border border-border bg-background p-6 sm:p-8">
          <h2 className="font-display text-2xl">Tóm tắt gói</h2>
          <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
            <Item k="Gói" v={plan.name} />
            <Item k="Giá / tháng" v={formatVnd(plan.priceVnd)} />
            <Item k="Lượt thuê / tháng" v={`${plan.monthlyRentalLimit} lượt`} />
            <Item k="Slot tối đa" v={`${plan.maxActiveItems} sản phẩm`} />
            <Item k="Chu kỳ" v="Hàng tháng" />
            <Item k="Ngày reset tiếp theo" v={nextReset.split("-").reverse().join("/")} />
          </dl>

          <p className="mt-4 text-xs text-muted-foreground">
            {isUpgrade && "Nâng cấp sẽ thay gói hiện tại sau khi thanh toán thành công."}
            {isRenewal && "Gia hạn giữ gói và reset lượt theo chu kỳ mới."}
            {!current && "Gói bắt đầu ngay sau khi xác nhận thanh toán."}
          </p>

          {/* Địa chỉ giao nhận */}
          <div className="mt-8 border-t border-border pt-6">
            <h3 className="tracking-luxe text-xs text-sage-foreground">Địa chỉ nhận đồ</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              REWEAR sẽ liên hệ xác nhận lịch giao/nhận tại đây sau khi gói được kích hoạt.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="tracking-luxe mb-1 block text-xs text-sage-foreground">
                  Địa chỉ cụ thể <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Số nhà, tên đường, phường/xã..."
                  className="w-full border border-border bg-background px-3 py-2 text-sm outline-none focus:border-foreground"
                />
              </div>
            </div>
          </div>

          {cccd && (
            <div className="mt-6">
              <CccdStatusBanner verification={cccd} />
            </div>
          )}

          <div className="mt-8 flex flex-wrap gap-3 border-t border-border pt-6">
            <button
              type="button"
              onClick={() => navigate({ to: "/plans" })}
              className="tracking-luxe rounded-full border border-border px-5 py-2.5 text-sm hover:border-foreground"
            >
              Huỷ
            </button>
            <button
              type="button"
              disabled={!deliveryAddress.trim()}
              onClick={() => setStep(needsCccdForm ? "cccd" : "payment")}
              className="tracking-luxe rounded-full bg-foreground px-6 py-2.5 text-sm text-background hover:bg-foreground/85 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Tiếp tục →
            </button>
          </div>
        </section>
      )}

      {/* Step: CCCD */}
      {step === "cccd" && user && (
        <section className="mt-10 border border-border bg-background p-6 sm:p-8">
          <h2 className="mb-2 font-display text-2xl">Xác minh CCCD</h2>
          <p className="mb-6 text-sm text-muted-foreground">
            Bắt buộc trước khi thanh toán. Ảnh CCCD được lưu riêng tư, không công khai.
          </p>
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

      {/* Step: Payment */}
      {step === "payment" && user && cccd && (
        <section className="mt-10 border border-border bg-background p-6 sm:p-8">
          <h2 className="mb-6 font-display text-2xl">Thanh toán</h2>
          <PaymentStep
            summary={{
              rentalType: `Gói ${plan.name}`,
              rentAmountVnd: plan.priceVnd,
              depositVnd: 0,
              totalVnd: plan.priceVnd,
            }}
            confirmLabel={ctaLabel}
            onBack={() => setStep(needsCccdForm ? "cccd" : "review")}
            onConfirm={async (method) => {
              const result = await completePackageCheckout(user.id, {
                planId: plan.id,
                paymentMethod: method,
                cccdVerificationId: cccd.id,
                cccdVerificationStatus: cccd.verificationStatus,
                isRenewal,
                deliveryAddress: deliveryAddress.trim() || undefined,
              });
              if (!result.ok) throw new Error(result.error);
              await refreshWardrobe();
              setSuccess(result.data);
              setStep("success");
            }}
          />
        </section>
      )}

      {/* Guard: payment step reached but CCCD missing */}
      {step === "payment" && user && !cccd && (
        <section className="mt-10 border border-border bg-background p-6 sm:p-8">
          <p className="text-sm text-muted-foreground">Vui lòng hoàn tất xác minh CCCD trước.</p>
          <button
            type="button"
            onClick={() => setStep("cccd")}
            className="tracking-luxe mt-4 rounded-full bg-foreground px-6 py-2.5 text-sm text-background"
          >
            Xác minh CCCD →
          </button>
        </section>
      )}
    </div>
  );
}

function Item({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="tracking-luxe text-xs text-sage-foreground">{k}</dt>
      <dd className="mt-1">{v}</dd>
    </div>
  );
}
