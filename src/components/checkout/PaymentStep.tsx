import { useState } from "react";
import { formatVnd } from "@/lib/data";
import { PAYMENT_METHOD_LABELS, type PaymentMethod } from "@/lib/checkout/types";

export type PaymentSummary = {
  productName?: string;
  rentalType: string;
  eventDate?: string;
  startDate?: string;
  returnDate?: string;
  primarySize?: string;
  backupSize?: string;
  secondStyle?: string;
  rentAmountVnd: number;
  depositVnd: number;
  totalVnd: number;
};

type Props = {
  summary: PaymentSummary;
  onBack: () => void;
  onConfirm: (method: PaymentMethod) => Promise<void>;
  confirmLabel?: string;
};

const METHODS: PaymentMethod[] = ["bank_transfer", "ewallet", "pickup", "card_placeholder"];

export function PaymentStep({
  summary,
  onBack,
  onConfirm,
  confirmLabel = "Xác nhận thanh toán",
}: Props) {
  const [method, setMethod] = useState<PaymentMethod>("bank_transfer");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePay = async () => {
    if (method === "card_placeholder") {
      setError("Thanh toán thẻ chưa được tích hợp — vui lòng chọn phương thức khác.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onConfirm(method);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Thanh toán thất bại.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border border-border bg-cream/30 p-5 text-sm">
        <p className="tracking-luxe text-xs text-sage-foreground">Tóm tắt đơn</p>
        {summary.productName && <p className="mt-2 font-medium">{summary.productName}</p>}
        <dl className="mt-4 grid gap-2 sm:grid-cols-2">
          <SummaryItem k="Loại" v={summary.rentalType} />
          {summary.eventDate && <SummaryItem k="Ngày sự kiện" v={summary.eventDate} />}
          {summary.startDate && <SummaryItem k="Bắt đầu thuê" v={summary.startDate} />}
          {summary.returnDate && <SummaryItem k="Ngày trả" v={summary.returnDate} />}
          {summary.primarySize && <SummaryItem k="Size" v={summary.primarySize} />}
          {summary.backupSize && <SummaryItem k="Backup" v={summary.backupSize} />}
          {summary.secondStyle && <SummaryItem k="Style phụ" v={summary.secondStyle} />}
        </dl>
        <div className="mt-4 space-y-1 border-t border-border pt-4">
          <Row k="Phí thuê" v={formatVnd(summary.rentAmountVnd)} />
          {summary.depositVnd > 0 && <Row k="Tiền cọc" v={formatVnd(summary.depositVnd)} />}
          <Row k="Tổng thanh toán" v={formatVnd(summary.totalVnd)} bold />
        </div>
      </div>

      <div>
        <p className="tracking-luxe mb-3 text-xs text-sage-foreground">Phương thức thanh toán</p>
        <div className="space-y-2">
          {METHODS.map((m) => (
            <label
              key={m}
              className={`flex cursor-pointer items-center gap-3 border p-4 transition ${
                method === m ? "border-foreground bg-foreground/5" : "border-border hover:border-foreground/50"
              }`}
            >
              <input
                type="radio"
                name="payment"
                checked={method === m}
                onChange={() => setMethod(m)}
                className="accent-foreground"
              />
              <span className="text-sm">{PAYMENT_METHOD_LABELS[m]}</span>
            </label>
          ))}
        </div>
      </div>

      {method === "bank_transfer" && (
        <p className="text-xs text-muted-foreground">
          Chuyển khoản: REWEAR · Vietcombank · 1234567890 · Nội dung: REWEAR + SĐT của bạn.
        </p>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex flex-wrap gap-3 border-t border-border pt-6">
        <button
          type="button"
          onClick={onBack}
          className="tracking-luxe rounded-full border border-border px-5 py-2.5 text-sm hover:border-foreground"
        >
          ← Quay lại
        </button>
        <button
          type="button"
          onClick={handlePay}
          disabled={submitting}
          className="tracking-luxe rounded-full bg-foreground px-6 py-2.5 text-sm text-background hover:bg-foreground/85 disabled:opacity-40"
        >
          {submitting ? "Đang xử lý…" : confirmLabel}
        </button>
      </div>
    </div>
  );
}

function SummaryItem({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{k}</dt>
      <dd className="text-sm">{v}</dd>
    </div>
  );
}

function Row({ k, v, bold }: { k: string; v: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between ${bold ? "font-medium" : ""}`}>
      <span className="text-muted-foreground">{k}</span>
      <span>{v}</span>
    </div>
  );
}
