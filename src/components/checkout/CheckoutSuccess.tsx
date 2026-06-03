import { Link } from "@tanstack/react-router";
import { PAYMENT_METHOD_LABELS, type PaymentMethod } from "@/lib/checkout/types";
import { formatVnd } from "@/lib/data";

type Props = {
  title?: string;
  rentalId?: string;
  orderId?: string;
  itemCount?: number;
  paymentId?: string;
  paymentStatus: string;
  cccdVerificationStatus: string;
  paymentMethod: PaymentMethod;
  totalVnd?: number;
  remainingRentalsAfter?: number | null;
};

const PAYMENT_STATUS_LABELS: Record<string, string> = {
  paid: "Đã thanh toán",
  pending: "Đang chờ",
  failed: "Thất bại",
};

const CCCD_STATUS_LABELS: Record<string, string> = {
  verified: "Đã xác minh",
  pending: "Đang chờ",
  rejected: "Từ chối",
};

function formatStatus(value: string, labels: Record<string, string>) {
  const key = value.toLowerCase();
  return labels[key] ?? value;
}

export function CheckoutSuccess({
  title = "Đơn thuê đã được tạo thành công",
  rentalId,
  orderId,
  itemCount,
  paymentId,
  paymentStatus,
  cccdVerificationStatus,
  paymentMethod,
  totalVnd,
  remainingRentalsAfter,
}: Props) {
  return (
    <div className="border border-sage-foreground/40 bg-sage p-8 text-sage-foreground">
      <p className="tracking-luxe text-xs">Thành công</p>
      <h2 className="mt-2 font-display text-3xl">{title}</h2>
      <dl className="mt-6 space-y-3 text-sm">
        {orderId ? (
          <div>
            <dt className="tracking-luxe text-xs opacity-80">Mã đơn thuê</dt>
            <dd className="mt-0.5 font-mono text-xs">{orderId}</dd>
          </div>
        ) : null}
        {rentalId ? (
          <div>
            <dt className="tracking-luxe text-xs opacity-80">Mã đơn thuê</dt>
            <dd className="mt-0.5 font-mono text-xs">{rentalId}</dd>
          </div>
        ) : null}
        {itemCount != null && itemCount > 0 ? (
          <div>
            <dt className="tracking-luxe text-xs opacity-80">Số món thuê</dt>
            <dd className="mt-0.5">{itemCount} món</dd>
          </div>
        ) : null}
        {paymentId ? (
          <div>
            <dt className="tracking-luxe text-xs opacity-80">Mã thanh toán gói</dt>
            <dd className="mt-0.5 font-mono text-xs">{paymentId}</dd>
          </div>
        ) : null}
        <div>
          <dt className="tracking-luxe text-xs opacity-80">Trạng thái thanh toán</dt>
          <dd className="mt-0.5">{formatStatus(paymentStatus, PAYMENT_STATUS_LABELS)}</dd>
        </div>
        <div>
          <dt className="tracking-luxe text-xs opacity-80">Xác minh CCCD</dt>
          <dd className="mt-0.5">{formatStatus(cccdVerificationStatus, CCCD_STATUS_LABELS)}</dd>
        </div>
        <div>
          <dt className="tracking-luxe text-xs opacity-80">Phương thức</dt>
          <dd className="mt-0.5">{PAYMENT_METHOD_LABELS[paymentMethod]}</dd>
        </div>
        {remainingRentalsAfter != null ? (
          <div>
            <dt className="tracking-luxe text-xs opacity-80">Lượt thuê còn lại</dt>
            <dd className="mt-0.5">{remainingRentalsAfter} lượt</dd>
          </div>
        ) : null}
        {totalVnd != null ? (
          <div>
            <dt className="tracking-luxe text-xs opacity-80">Tổng</dt>
            <dd className="mt-0.5 font-display text-lg">{formatVnd(totalVnd)}</dd>
          </div>
        ) : null}
      </dl>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          to="/wardrobe"
          className="tracking-luxe rounded-full bg-foreground px-5 py-2.5 text-sm text-background hover:bg-foreground/85"
        >
          Về tủ đồ cá nhân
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