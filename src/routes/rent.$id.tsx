import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { AuthGuard } from "@/components/AuthGuard";
import { apiGet } from "@/lib/api";
import { mapApiProductToUi, type ApiProduct } from "@/lib/apiProducts";
import { formatVnd, getProductStatus, type Product } from "@/lib/data";
import {
  activeItemsCount,
  addSubscriptionRental,
  remainingRentals,
  useWardrobe,
} from "@/lib/wardrobeStore";
import { useAuth } from "@/lib/authContext";
import { AvailableForDateSection } from "@/components/recommendations/AvailableForDateSection";
import { trackProductInteraction } from "@/lib/recommendationTracking";
import { CCCDVerificationStep, loadCccdForUser } from "@/components/checkout/CCCDVerificationStep";
import { PaymentStep } from "@/components/checkout/PaymentStep";
import { CheckoutSuccess } from "@/components/checkout/CheckoutSuccess";
import { FulfillmentSelector } from "@/components/checkout/FulfillmentSelector";
import { toFulfillmentPayload, validateFulfillment } from "@/lib/fulfillment/fulfillmentStore";
import { completeOneTimeCheckout } from "@/lib/checkout/checkoutService";
import {
  ONE_TIME_DEPOSIT_VND,
  type CheckoutSuccessInfo,
  type PaymentMethod,
} from "@/lib/checkout/types";
import type { CccdVerification } from "@/lib/cccd/cccdService";
import { refreshWardrobe } from "@/lib/wardrobeStore";

export const Route = createFileRoute("/rent/$id")({
  head: () => ({ meta: [{ title: "Quy trình thuê — REWEAR" }] }),
  loader: async ({ params }) => {
    const id = Number(params.id);
    if (!Number.isFinite(id)) throw notFound();
    try {
      const apiProduct = await apiGet<ApiProduct>(`/products/${id}`);
      return { product: mapApiProductToUi(apiProduct) };
    } catch {
      throw notFound();
    }
  },
  notFoundComponent: () => (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        <h1 className="font-display text-4xl">Không tìm thấy món đồ</h1>
        <Link to="/catalog" className="tracking-luxe mt-6 inline-block border-b border-foreground pb-1">
          Quay lại tủ đồ
        </Link>
      </div>
    </div>
  ),
  errorComponent: ({ error }) => <div className="p-10">{error.message}</div>,
  component: RentalFlowPage,
});

type Mode = "onetime" | "subscription";

type SecondStyle = {
  id: string;
  name: string;
  image: string;
  priceVnd: number;
};

const SECOND_STYLE_PRICE_VND = 250_000;

const SECOND_STYLE_OPTIONS: SecondStyle[] = [
  {
    id: "ss-cardigan",
    name: "Cardigan oversize",
    image: "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=400",
    priceVnd: SECOND_STYLE_PRICE_VND,
  },
  {
    id: "ss-skirt",
    name: "Chân váy midi",
    image: "https://images.unsplash.com/photo-1592878904946-b3cd8ae243d0?w=400",
    priceVnd: SECOND_STYLE_PRICE_VND,
  },
  {
    id: "ss-shirt",
    name: "Áo sơ mi linen",
    image: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=400",
    priceVnd: SECOND_STYLE_PRICE_VND,
  },
];

function formatDisplayDate(iso: string) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function daysIso(daysFromToday: number) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  return d.toISOString().slice(0, 10);
}

function StatusBadge({ status }: { status: string }) {
  const cls: Record<string, string> = {
    Available: "border-sage-foreground/40 bg-sage text-sage-foreground",
    Rented: "border-border bg-muted text-muted-foreground",
    "Coming Soon": "border-border bg-muted text-foreground",
  };
  return (
    <span
      className={`tracking-luxe rounded-full border px-2.5 py-1 text-[10px] font-medium ${
        cls[status] ?? "border-border bg-muted text-foreground"
      }`}
    >
      {status}
    </span>
  );
}

function StepHeader({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center gap-3 text-xs text-muted-foreground">
      <span className="tracking-luxe">
        Bước {current} / {total}
      </span>
      <div className="flex flex-1 gap-1.5">
        {Array.from({ length: total }, (_, i) => (
          <div
            key={i}
            className={`h-0.5 flex-1 ${i < current ? "bg-foreground" : "bg-border"}`}
          />
        ))}
      </div>
    </div>
  );
}

function RentalFlowPage() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <AuthGuard>
        <RentalFlowBody />
      </AuthGuard>
      <SiteFooter />
    </div>
  );
}

function RentalFlowBody() {
  const { product } = Route.useLoaderData();
  const [mode, setMode] = useState<Mode | null>(null);

  return (
    <>
      <div className="mx-auto max-w-5xl px-6 py-12">
        <Link
          to="/products/$id"
          params={{ id: product.id }}
          className="tracking-luxe text-xs text-muted-foreground hover:text-foreground"
        >
          ← Quay lại sản phẩm
        </Link>

        <div className="mt-6 grid gap-6 md:grid-cols-[1fr_280px]">
          <div>
            <span className="tracking-luxe text-sage-foreground">Quy trình thuê</span>
            <h1 className="mt-2 font-display text-4xl md:text-5xl">{product.name}</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {product.brand} · {formatVnd(product.rentPrice)} / tuần
            </p>
            <div className="mt-4">
              <StatusBadge status={getProductStatus(product)} />
            </div>
          </div>
          <div className="hidden md:block">
            <img src={product.image} alt={product.name} className="aspect-[4/5] w-full object-cover" />
          </div>
        </div>

        <div className="mt-10">
          {mode === null && <ModeSelector product={product} onSelect={setMode} />}
          {mode === "onetime" && (
            <OneTimeFlow product={product} onBack={() => setMode(null)} />
          )}
          {mode === "subscription" && (
            <SubscriptionFlow product={product} onBack={() => setMode(null)} />
          )}
        </div>
      </div>
    </>
  );
}

function ModeSelector({
  product,
  onSelect,
}: {
  product: Product;
  onSelect: (m: Mode) => void;
}) {
  const status = getProductStatus(product);
  const canRent = status === "Available";
  return (
    <div>
      <h2 className="font-display text-2xl">Chọn hình thức thuê</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Bạn có thể thuê lẻ theo ngày sự kiện, hoặc dùng lượt của gói tháng.
      </p>

      {!canRent && (
        <div className="mt-6 rounded-md border border-border bg-muted p-4 text-sm">
          Sản phẩm hiện không sẵn sàng cho thuê. Bạn vẫn có thể xem chi tiết.
        </div>
      )}

      <div className="mt-8 grid gap-5 md:grid-cols-2">
        <div className="flex flex-col border border-border bg-background p-6">
          <span className="tracking-luxe text-sage-foreground">Thuê lẻ</span>
          <h3 className="mt-2 font-display text-2xl">One-time Rental</h3>
          <p className="mt-3 text-sm text-muted-foreground">
            Rent this item for a specific event or short period. Có ngày sự kiện, có size phụ miễn phí.
          </p>
          <button
            type="button"
            disabled={!canRent}
            onClick={() => onSelect("onetime")}
            className="tracking-luxe mt-8 rounded-full bg-foreground py-3 text-sm text-background transition hover:bg-foreground/85 disabled:opacity-40"
          >
            Continue with One-time Rental
          </button>
        </div>

        <div className="flex flex-col border border-foreground bg-foreground p-6 text-background">
          <span className="tracking-luxe text-background/70">Thuê theo gói</span>
          <h3 className="mt-2 font-display text-2xl">Subscription Rental</h3>
          <p className="mt-3 text-sm text-background/80">
            Use your monthly plan slots to rent this item. Không tính phí theo lần, chỉ trừ 1 lượt trong gói.
          </p>
          <button
            type="button"
            disabled={!canRent}
            onClick={() => onSelect("subscription")}
            className="tracking-luxe mt-8 rounded-full bg-background py-3 text-sm text-foreground transition hover:bg-background/90 disabled:opacity-50"
          >
            Use Subscription Slot
          </button>
        </div>
      </div>
    </div>
  );
}

function OneTimeFlow({ product, onBack }: { product: Product; onBack: () => void }) {
  const status = getProductStatus(product);
  const canRent = status === "Available";
  const { user } = useAuth();

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5 | 6 | 7>(1);
  const [eventDate, setEventDate] = useState("");
  const [startDate, setStartDate] = useState(todayIso());
  const [returnDate, setReturnDate] = useState(daysIso(3));
  const [primarySize, setPrimarySize] = useState<string>(product.sizes[0] ?? "");
  const [backupSize, setBackupSize] = useState<string>("");
  const [secondStyle, setSecondStyle] = useState<SecondStyle | null>(null);
  const [cccdVerification, setCccdVerification] = useState<CccdVerification | null>(null);
  const [successInfo, setSuccessInfo] = useState<CheckoutSuccessInfo | null>(null);
  const [fulfillmentError, setFulfillmentError] = useState<string | null>(null);

  const minStartDate = todayIso();
  const datesValid = useMemo(() => {
    if (!eventDate || !startDate || !returnDate) return false;
    return new Date(returnDate) > new Date(startDate);
  }, [eventDate, startDate, returnDate]);

  const sizesValid = useMemo(() => {
    if (!primarySize) return false;
    if (backupSize && backupSize === primarySize) return false;
    return true;
  }, [primarySize, backupSize]);

  const rentAmountVnd = product.rentPrice + (secondStyle?.priceVnd ?? 0);
  const depositVnd = ONE_TIME_DEPOSIT_VND;
  const totalPriceVnd = rentAmountVnd + depositVnd;

  useEffect(() => {
    if (step === 5 && user?.id && !cccdVerification) {
      void loadCccdForUser(user.id).then(setCccdVerification);
    }
  }, [step, user?.id, cccdVerification]);

  if (step === 7 && successInfo) {
    return (
      <CheckoutSuccess
        rentalId={successInfo.rentalId}
        paymentStatus={successInfo.paymentStatus}
        cccdVerificationStatus={successInfo.cccdVerificationStatus}
        paymentMethod={successInfo.paymentMethod}
        totalVnd={successInfo.totalPriceVnd}
      />
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="tracking-luxe text-xs text-muted-foreground hover:text-foreground"
        >
          ← Đổi hình thức thuê
        </button>
        <StepHeader current={step} total={7} />
      </div>

      {step === 1 && (
        <Section title="Bước 1 · Chọn ngày thuê">
          <p className="text-sm text-muted-foreground">
            Chỉ những sản phẩm <strong className="text-foreground">Available</strong> mới đặt được cho ngày đã chọn.
          </p>
          <div className="mt-6 grid gap-5 sm:grid-cols-3">
            <DateField label="Ngày sự kiện" value={eventDate} onChange={setEventDate} min={minStartDate} />
            <DateField label="Ngày bắt đầu thuê" value={startDate} onChange={setStartDate} min={minStartDate} />
            <DateField
              label="Ngày trả"
              value={returnDate}
              onChange={setReturnDate}
              min={startDate || minStartDate}
            />
          </div>
          {!datesValid && eventDate && startDate && returnDate && (
            <p className="mt-3 text-xs text-destructive">Ngày trả phải sau ngày bắt đầu.</p>
          )}
          {!canRent && (
            <p className="mt-4 text-sm text-destructive">
              Món này hiện không sẵn sàng cho thuê.
            </p>
          )}

          {(eventDate || startDate) && (
            <div className="mt-10 border-t border-border pt-8">
              <AvailableForDateSection
                selectedDate={eventDate || startDate}
                userId={user?.id}
                excludeProductId={product.id}
              />
            </div>
          )}

          <Nav onNext={() => setStep(2)} nextDisabled={!datesValid || !canRent} />
        </Section>
      )}

      {step === 2 && (
        <Section title="Bước 2 · Chọn size">
          <p className="text-sm text-muted-foreground">
            Backup size is free and helps ensure the item fits you.
          </p>

          <div className="mt-6">
            <div className="tracking-luxe mb-2 text-xs text-sage-foreground">Primary size (bắt buộc)</div>
            <SizePicker sizes={product.sizes} value={primarySize} onChange={setPrimarySize} />
          </div>

          <div className="mt-6">
            <div className="tracking-luxe mb-2 text-xs text-sage-foreground">
              Backup size (tuỳ chọn · miễn phí)
            </div>
            <SizePicker
              sizes={product.sizes}
              value={backupSize}
              onChange={setBackupSize}
              allowClear
              disabledValue={primarySize}
            />
            {backupSize && backupSize === primarySize && (
              <p className="mt-2 text-xs text-destructive">Backup size phải khác với primary size.</p>
            )}
          </div>

          <Nav onBack={() => setStep(1)} onNext={() => setStep(3)} nextDisabled={!sizesValid} />
        </Section>
      )}

      {step === 3 && (
        <Section title="Bước 3 · Style thứ hai (tuỳ chọn)">
          <p className="text-sm text-muted-foreground">
            Add a second style for backup. Phụ thu cố định {formatVnd(SECOND_STYLE_PRICE_VND)}.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {SECOND_STYLE_OPTIONS.map((o) => {
              const active = secondStyle?.id === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setSecondStyle(active ? null : o)}
                  className={`group flex flex-col overflow-hidden border text-left transition ${
                    active ? "border-foreground" : "border-border hover:border-foreground/60"
                  }`}
                >
                  <img src={o.image} alt={o.name} className="aspect-[4/5] w-full object-cover" />
                  <div className="flex items-center justify-between gap-2 p-3">
                    <div>
                      <div className="text-sm font-medium">{o.name}</div>
                      <div className="text-xs text-muted-foreground">{formatVnd(o.priceVnd)}</div>
                    </div>
                    <span
                      className={`tracking-luxe rounded-full border px-2 py-0.5 text-[10px] ${
                        active ? "border-foreground bg-foreground text-background" : "border-border"
                      }`}
                    >
                      {active ? "Đã chọn" : "Chọn"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
          <Nav onBack={() => setStep(2)} onNext={() => setStep(4)} />
        </Section>
      )}

      {step === 4 && (
        <Section title="Bước 4 · Xem lại đơn">
          <div className="grid gap-6 md:grid-cols-2">
            <SummaryRow k="Sản phẩm" v={product.name} />
            <SummaryRow k="Loại thuê" v="One-time Rental" />
            <SummaryRow k="Ngày sự kiện" v={formatDisplayDate(eventDate)} />
            <SummaryRow k="Bắt đầu thuê" v={formatDisplayDate(startDate)} />
            <SummaryRow k="Ngày trả" v={formatDisplayDate(returnDate)} />
            <SummaryRow k="Primary size" v={primarySize} />
            <SummaryRow k="Backup size" v={backupSize || "—"} />
            <SummaryRow
              k="Style thứ hai"
              v={secondStyle ? `${secondStyle.name} (+${formatVnd(secondStyle.priceVnd)})` : "Không chọn"}
            />
          </div>
          <div className="mt-6 space-y-2 border-t border-border pt-4 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Phí thuê</span>
              <span>{formatVnd(rentAmountVnd)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tiền cọc</span>
              <span>{formatVnd(depositVnd)}</span>
            </div>
            <div className="flex justify-between font-medium">
              <span>Tổng dự kiến</span>
              <span className="font-display text-xl">{formatVnd(totalPriceVnd)}</span>
            </div>
            </div>
          <div className="mt-8">
            <FulfillmentSelector />
          </div>
          {fulfillmentError && <p className="mt-3 text-sm text-destructive">{fulfillmentError}</p>}
          <Nav
            onBack={() => setStep(3)}
            onNext={() => {
              const err = validateFulfillment();
              if (err) {
                setFulfillmentError(err);
                return;
              }
              setFulfillmentError(null);
              setStep(5);
            }}
            nextLabel="Tiếp tục thanh toán"
          />
        </Section>
      )}

      {step === 5 && user && (
        <Section title="Bước 5 · Xác minh CCCD">
          <CCCDVerificationStep
            userId={user.id}
            initialVerification={cccdVerification}
            onVerified={(v) => {
              setCccdVerification(v);
              setStep(6);
            }}
            onBack={() => setStep(4)}
          />
        </Section>
      )}

      {step === 6 && user && cccdVerification && (
        <Section title="Bước 6 · Thanh toán">
          <PaymentStep
            summary={{
              productName: product.name,
              rentalType: "One-time Rental",
              eventDate: formatDisplayDate(eventDate),
              startDate: formatDisplayDate(startDate),
              returnDate: formatDisplayDate(returnDate),
              primarySize,
              backupSize: backupSize || "—",
              secondStyle: secondStyle?.name,
              rentAmountVnd,
              depositVnd,
              totalVnd: totalPriceVnd,
            }}
            onBack={() => setStep(5)}
            onConfirm={async (method) => {
              const result = await completeOneTimeCheckout(user.id, {
                productId: product.id,
                productName: product.name,
                image: product.image,
                eventDate,
                startDate,
                returnDate,
                primarySize,
                backupSize: backupSize || null,
                secondStyleName: secondStyle?.name ?? null,
                rentPriceVnd: rentAmountVnd,
                depositVnd,
                totalPriceVnd,
                paymentMethod: method,
                cccdVerificationId: cccdVerification.id,
                cccdVerificationStatus: cccdVerification.verificationStatus,
                fulfillment: toFulfillmentPayload(),
              });
              if (!result.ok) throw new Error(result.error);
              void trackProductInteraction(user.id, product.id, "rent");
              await refreshWardrobe();
              setSuccessInfo(result.data);
              setStep(7);
            }}
          />
        </Section>
      )}
    </div>
  );
}

function SubscriptionFlow({ product, onBack }: { product: Product; onBack: () => void }) {
  const status = getProductStatus(product);
  const canRent = status === "Available";
  const navigate = useNavigate();
  const { user } = useAuth();
  const state = useWardrobe();
  const sub = state.subscription;
  const remaining = remainingRentals(state);
  const active = activeItemsCount(state);
  const maxActive = sub?.maxActiveItems ?? 0;

  const [primarySize, setPrimarySize] = useState<string>(product.sizes[0] ?? "");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const hasPlan = sub !== null;
  const slotsFull = hasPlan && active >= maxActive;
  const noRentalsLeft = hasPlan && remaining <= 0;
  const sizeValid = !!primarySize;
  const canConfirm = canRent && hasPlan && !slotsFull && !noRentalsLeft && sizeValid;

  if (done) {
    return (
      <SuccessPanel
        title="Đã xác nhận thuê theo gói"
        message="Item added to your subscription wardrobe."
      />
    );
  }

  if (!hasPlan) {
    return (
      <Section title="Cần có gói thuê đang hoạt động">
        <p className="text-sm">
          You need an active subscription plan to rent this item with subscription.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/plans"
            className="tracking-luxe rounded-full bg-foreground px-5 py-2.5 text-sm text-background hover:bg-foreground/85"
          >
            View Plans
          </Link>
          <button
            type="button"
            onClick={onBack}
            className="tracking-luxe rounded-full border border-border px-5 py-2.5 text-sm hover:border-foreground"
          >
            ← Đổi hình thức thuê
          </button>
        </div>
      </Section>
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="tracking-luxe text-xs text-muted-foreground hover:text-foreground"
        >
          ← Đổi hình thức thuê
        </button>
        <StepHeader current={2} total={2} />
      </div>

      <Section title="Trạng thái gói">
        <div className="grid gap-4 sm:grid-cols-3">
          <Info k="Gói" v={sub.planName} />
          <Info k="Còn lại trong tháng" v={`${remaining} / ${sub.monthlyRentalLimit}`} />
          <Info k="Slot đang dùng" v={`${active} / ${sub.maxActiveItems}`} />
        </div>
        {noRentalsLeft && (
          <p className="mt-4 text-sm text-destructive">
            You have used all rental turns for this month.
          </p>
        )}
        {slotsFull && (
          <p className="mt-4 text-sm text-destructive">
            Your wardrobe slots are full. Please return an item before renting another one.
          </p>
        )}
      </Section>

      <Section title="Chọn size" className="mt-8">
        <p className="text-sm text-muted-foreground">
          Với gói tháng, chỉ cần chọn 1 size. Backup size dành cho thuê lẻ.
        </p>
        <div className="mt-4">
          <SizePicker sizes={product.sizes} value={primarySize} onChange={setPrimarySize} />
        </div>
      </Section>

      <Section title="Xác nhận" className="mt-8">
        <div className="grid gap-6 md:grid-cols-2">
          <SummaryRow k="Sản phẩm" v={product.name} />
          <SummaryRow k="Loại thuê" v="Subscription" />
          <SummaryRow k="Size" v={primarySize || "—"} />
          <SummaryRow k="Gói" v={sub.planName} />
        </div>
        {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
        <Nav
          onBack={onBack}
          backLabel="Đổi hình thức"
          onNext={async () => {
            if (submitting) return;
            setSubmitting(true);
            setError(null);
            const result = await addSubscriptionRental({
              productId: product.id,
              productName: product.name,
              image: product.image,
              size: primarySize,
              startDate: todayIso(),
              returnDate: daysIso(7),
            });
            setSubmitting(false);
            if (!result.ok) {
              if (result.reason === "NO_PLAN")
                setError("You need an active subscription plan to rent this item with subscription.");
              else if (result.reason === "NO_RENTALS_LEFT")
                setError("You have used all rental turns for this month.");
              else if (result.reason === "SLOTS_FULL")
                setError("Your wardrobe slots are full. Please return an item before renting another one.");
              else setError(result.message ?? "Không lưu được đơn thuê.");
              return;
            }
            if (user) void trackProductInteraction(user.id, product.id, "rent");
            setDone(true);
            setTimeout(() => navigate({ to: "/wardrobe" }), 1500);
          }}
          nextLabel={submitting ? "Đang xác nhận…" : "Confirm Rental"}
          nextDisabled={!canConfirm || submitting}
        />
      </Section>
    </div>
  );
}

function Section({
  title,
  children,
  className,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`border border-border bg-background p-6 sm:p-8 ${className ?? ""}`}>
      <h2 className="mb-5 font-display text-2xl">{title}</h2>
      {children}
    </section>
  );
}

function DateField({
  label,
  value,
  onChange,
  min,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  min?: string;
}) {
  return (
    <label className="block">
      <span className="tracking-luxe mb-1 block text-xs text-sage-foreground">{label}</span>
      <input
        type="date"
        value={value}
        min={min}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border-b border-border bg-transparent py-2 text-base outline-none focus:border-foreground"
      />
    </label>
  );
}

function SizePicker({
  sizes,
  value,
  onChange,
  allowClear,
  disabledValue,
}: {
  sizes: string[];
  value: string;
  onChange: (v: string) => void;
  allowClear?: boolean;
  disabledValue?: string;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {sizes.map((s) => {
        const active = value === s;
        const disabled = disabledValue === s;
        return (
          <button
            key={s}
            type="button"
            disabled={disabled}
            onClick={() => onChange(active && allowClear ? "" : s)}
            className={`size-11 rounded-full border text-sm transition ${
              active
                ? "border-foreground bg-foreground text-background"
                : "border-border hover:border-foreground"
            } disabled:cursor-not-allowed disabled:opacity-40`}
            title={disabled ? "Trùng với primary size" : undefined}
          >
            {s}
          </button>
        );
      })}
      {allowClear && value && (
        <button
          type="button"
          onClick={() => onChange("")}
          className="rounded-full border border-border px-3 text-xs hover:border-foreground"
        >
          Bỏ chọn
        </button>
      )}
    </div>
  );
}

function Nav({
  onBack,
  onNext,
  nextDisabled,
  nextLabel = "Tiếp tục",
  backLabel = "Quay lại",
}: {
  onBack?: () => void;
  onNext?: () => void;
  nextDisabled?: boolean;
  nextLabel?: string;
  backLabel?: string;
}) {
  return (
    <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6">
      {onBack ? (
        <button
          type="button"
          onClick={onBack}
          className="tracking-luxe rounded-full border border-border px-5 py-2.5 text-sm hover:border-foreground"
        >
          ← {backLabel}
        </button>
      ) : (
        <span />
      )}
      {onNext && (
        <button
          type="button"
          onClick={onNext}
          disabled={nextDisabled}
          className="tracking-luxe rounded-full bg-foreground px-6 py-2.5 text-sm text-background transition hover:bg-foreground/85 disabled:opacity-40"
        >
          {nextLabel} →
        </button>
      )}
    </div>
  );
}

function SummaryRow({ k, v }: { k: string; v: string }) {
  return (
    <div className="border-b border-border/60 pb-3">
      <div className="tracking-luxe text-xs text-sage-foreground">{k}</div>
      <div className="mt-1 text-sm">{v}</div>
    </div>
  );
}

function Info({ k, v }: { k: string; v: string }) {
  return (
    <div className="border border-border bg-background p-4">
      <div className="tracking-luxe text-xs text-sage-foreground">{k}</div>
      <div className="mt-1 font-display text-lg">{v}</div>
    </div>
  );
}

function SuccessPanel({ title, message }: { title: string; message: string }) {
  return (
    <div className="border border-sage-foreground/40 bg-sage p-8 text-sage-foreground">
      <div className="tracking-luxe text-xs">Thành công</div>
      <h2 className="mt-2 font-display text-3xl">{title}</h2>
      <p className="mt-3 text-sm">{message}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          to="/wardrobe"
          className="tracking-luxe rounded-full bg-foreground px-5 py-2.5 text-sm text-background hover:bg-foreground/85"
        >
          Đến Tủ đồ cá nhân
        </Link>
        <Link
          to="/catalog"
          className="tracking-luxe rounded-full border border-foreground px-5 py-2.5 text-sm hover:bg-foreground hover:text-background"
        >
          Tiếp tục xem tủ đồ
        </Link>
      </div>
    </div>
  );
}
