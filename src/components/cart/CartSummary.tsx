import { formatVnd } from "@/lib/data";
import type { CartCheckoutSummary } from "@/lib/cart/types";

export function CartSummary({ summary }: { summary: CartCheckoutSummary }) {
  const coveredCount = Math.min(summary.packageItemCount, summary.remainingBefore);
  const paidExtraCount = summary.packageItemCount - coveredCount + summary.oneTimeItemCount;

  return (
    <div className="space-y-2.5 border border-border bg-cream/40 p-4 text-sm">
      <p className="tracking-luxe text-xs text-sage-foreground">Tóm tắt giỏ</p>

      {summary.planName ? (
        <>
          <Row k="Gói" v={summary.planName} />
          <Row k="Quota còn lại" v={`${summary.remainingBefore} lượt`} />
          {coveredCount > 0 && (
            <Row
              k={`Được gói bao gồm`}
              v={`${coveredCount} món · 0đ`}
              vClass="text-sage-foreground font-medium"
            />
          )}
          {paidExtraCount > 0 && (
            <Row
              k="Tính phí thêm"
              v={`${paidExtraCount} món`}
              vClass="text-amber-700"
            />
          )}
          <Row k="Lượt còn sau checkout" v={`${summary.remainingAfter} lượt`} />
        </>
      ) : (
        <Row k="Số món" v={`${summary.itemCount} món · Thuê lẻ`} />
      )}

      {summary.exceedsQuota && (
        <p className="rounded bg-amber-50 px-2 py-1.5 text-xs text-amber-700">
          Một số món vượt quota gói — sẽ tính phí thuê lẻ (giá thuê + 200.000đ đặt cọc).
        </p>
      )}

      <div className="border-t border-border/60 pt-2.5">
        <div className="flex justify-between text-sm font-medium">
          <span>Tổng tạm tính</span>
          <span>{formatVnd(summary.estimatedTotalVnd)}</span>
        </div>
        {summary.packageCovered && summary.estimatedTotalVnd === 0 && (
          <p className="mt-0.5 text-right text-xs text-sage-foreground">Toàn bộ được gói bao gồm</p>
        )}
      </div>
    </div>
  );
}

function Row({
  k,
  v,
  vClass = "",
}: {
  k: string;
  v: string;
  vClass?: string;
}) {
  return (
    <div className="flex justify-between gap-4 text-xs">
      <span className="text-muted-foreground">{k}</span>
      <span className={vClass}>{v}</span>
    </div>
  );
}
