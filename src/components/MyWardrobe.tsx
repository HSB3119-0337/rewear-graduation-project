import { Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  activeItemsCount,
  currentRentals,
  remainingRentals,
  removeWishlist,
  rentalHistory,
  returnItem,
  useWardrobe,
  type Rental,
} from "@/lib/wardrobeStore";
import { useAuth } from "@/lib/authContext";
import { WardrobeRecommendationsSection } from "@/components/recommendations/WardrobeRecommendationsSection";

function formatDisplayDate(iso: string | null | undefined) {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

const statusBadgeClass: Record<string, string> = {
  Active: "border-sage-foreground/40 bg-sage text-sage-foreground",
  "In Use": "border-border bg-muted text-foreground",
  "Returning Soon": "border-amber-600/30 bg-amber-50 text-amber-900",
  Overdue: "border-destructive/40 bg-destructive/10 text-destructive",
  Returned: "border-border bg-background text-muted-foreground",
  Available: "border-sage-foreground/40 bg-sage/80 text-sage-foreground",
  "Coming Soon": "border-border bg-muted text-foreground",
  Rented: "border-border bg-muted text-muted-foreground",
};

function StatusBadge({ status }: { status: string }) {
  const cls = statusBadgeClass[status] ?? "border-border bg-muted text-foreground";
  return (
    <span className={`tracking-luxe rounded-full border px-2.5 py-1 text-[10px] font-medium ${cls}`}>
      {status}
    </span>
  );
}

export function MyWardrobe() {
  const state = useWardrobe();
  const { user, profile } = useAuth();
  const sub = state.subscription;
  const remaining = remainingRentals(state);
  const active = activeItemsCount(state);
  const current = currentRentals(state);
  const history = rentalHistory(state);

  const displayName = profile?.full_name || user?.email?.split("@")[0] || "Bạn";

  return (
    <div className="mx-auto max-w-7xl px-6 py-14">
      <div className="border-b border-border pb-8">
        <span className="tracking-luxe text-sage-foreground">Tủ đồ cá nhân · My Wardrobe</span>
        <h1 className="mt-2 font-display text-4xl sm:text-5xl">Xin chào, {displayName}</h1>
        {user?.email && <p className="mt-2 text-sm text-muted-foreground">{user.email}</p>}
      </div>

      {state.error && (
        <div className="mt-6 rounded-md border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          Không tải được dữ liệu tủ đồ: {state.error}
        </div>
      )}

      <section className="mt-10">
        <div className="border border-border bg-background p-6 sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-display text-2xl">Tóm tắt gói &amp; lượt thuê</h2>
            <div className="flex flex-wrap gap-4">
              <Link
                to="/plans"
                className="tracking-luxe text-xs border-b border-foreground/40 pb-0.5 hover:border-foreground"
              >
                Quản lý gói →
              </Link>
              {sub && (
                <Link
                  to="/plans/checkout/$planId"
                  params={{ planId: sub.planId }}
                  className="tracking-luxe text-xs border-b border-sage-foreground/60 pb-0.5 text-sage-foreground hover:border-sage-foreground"
                >
                  Gia hạn / nâng cấp →
                </Link>
              )}
            </div>
          </div>

          {state.loading && !sub ? (
            <p className="mt-6 text-sm text-muted-foreground">Đang tải gói…</p>
          ) : sub ? (
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <SummaryItem k="Gói hiện tại" v={sub.planName} large />
              <SummaryItem k="Giới hạn tháng" v={`${sub.monthlyRentalLimit} món / tháng`} />
              <SummaryItem k="Đã dùng tháng này" v={`${sub.usedRentalsThisMonth}`} />
              <SummaryItem k="Còn lại" v={`${remaining}`} large />
              <SummaryItem k="Slot tối đa" v={`${sub.maxActiveItems}`} />
              <SummaryItem k="Đang giữ" v={`${active} / ${sub.maxActiveItems}`} />
              <SummaryItem k="Ngày reset lượt" v={formatDisplayDate(sub.resetDate)} />
              <div className="space-y-1">
                <div className="tracking-luxe text-xs text-sage-foreground">Trạng thái gói</div>
                <div className="mt-1">
                  <StatusBadge status={sub.status} />
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-6 rounded-md border border-border bg-muted/40 p-5 text-sm">
              <p>Bạn chưa có gói thuê. Chọn gói để bắt đầu sử dụng lượt thuê theo tháng.</p>
              <Link
                to="/plans"
                className="tracking-luxe mt-4 inline-block rounded-full bg-foreground px-4 py-2 text-xs text-background hover:bg-foreground/85"
              >
                Xem các gói
              </Link>
            </div>
          )}
        </div>
      </section>

      {user && (
        <div className="mt-4 border-t border-border">
          <WardrobeRecommendationsSection userId={user.id} remainingCredits={remaining} />
        </div>
      )}

      <section className="mt-14">
        <h2 className="mb-6 font-display text-2xl">Đang thuê</h2>
        {state.loading && current.length === 0 ? (
          <p className="text-sm text-muted-foreground">Đang tải…</p>
        ) : current.length === 0 ? (
          <p className="text-sm text-muted-foreground">Bạn chưa có sản phẩm nào đang thuê.</p>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {current.map((r) => (
              <CurrentRentalCard key={r.id} rental={r} />
            ))}
          </div>
        )}
      </section>

      <section className="mt-14">
        <h2 className="mb-6 font-display text-2xl">Lịch sử thuê</h2>
        {history.length === 0 ? (
          <p className="text-sm text-muted-foreground">Chưa có lịch sử thuê.</p>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="tracking-luxe py-3 pr-4 font-normal text-sage-foreground">Sản phẩm</th>
                    <th className="tracking-luxe py-3 pr-4 font-normal text-sage-foreground">Size</th>
                    <th className="tracking-luxe py-3 pr-4 font-normal text-sage-foreground">Loại</th>
                    <th className="tracking-luxe py-3 pr-4 font-normal text-sage-foreground">Thuê</th>
                    <th className="tracking-luxe py-3 pr-4 font-normal text-sage-foreground">Trả</th>
                    <th className="tracking-luxe py-3 pr-4 font-normal text-sage-foreground">Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((h) => (
                    <tr key={h.id} className="border-b border-border/60">
                      <td className="py-4 pr-4 font-medium">{h.productName}</td>
                      <td className="py-4 pr-4 text-muted-foreground">{h.size}</td>
                      <td className="py-4 pr-4 text-muted-foreground">{h.rentalType}</td>
                      <td className="py-4 pr-4 text-muted-foreground">
                        {formatDisplayDate(h.startDate)}
                      </td>
                      <td className="py-4 pr-4 text-muted-foreground">
                        {formatDisplayDate(h.returnDate)}
                      </td>
                      <td className="py-4 pr-4">
                        <StatusBadge status={h.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="space-y-4 md:hidden">
              {history.map((h) => (
                <div key={h.id} className="border border-border bg-background p-4">
                  <div className="font-display text-lg">{h.productName}</div>
                  <div className="mt-2 text-sm text-muted-foreground">
                    {h.size} · {h.rentalType}
                  </div>
                  <div className="mt-2 text-xs text-muted-foreground">
                    Thuê {formatDisplayDate(h.startDate)} → Trả {formatDisplayDate(h.returnDate)}
                  </div>
                  <div className="mt-3">
                    <StatusBadge status={h.status} />
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      <section className="mt-14">
        <h2 className="mb-6 font-display text-2xl">Yêu thích</h2>
        {state.wishlist.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Chưa có mục yêu thích. Bấm "Lưu" trên trang sản phẩm để thêm.
          </p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {state.wishlist.map((w) => (
              <WishlistCard key={w.id} item={w} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function CurrentRentalCard({ rental }: { rental: Rental }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleReturn = async () => {
    setBusy(true);
    setError(null);
    const result = await returnItem(rental.id);
    setBusy(false);
    if (!result.ok) setError(result.error ?? "Không trả được");
  };

  return (
    <div className="flex flex-col border border-border bg-background sm:flex-row">
      <img
        src={rental.image}
        alt={rental.productName}
        className="aspect-[4/5] w-full object-cover sm:aspect-auto sm:h-auto sm:w-40"
      />
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="font-display text-xl">{rental.productName}</div>
          <div className="mt-2 space-y-1 text-sm text-muted-foreground">
            <div>
              Size: {rental.size}
              {rental.backupSize ? ` (backup ${rental.backupSize})` : ""}
            </div>
            <div>
              Loại: <span className="text-foreground">{rental.rentalType}</span>
            </div>
            <div>Bắt đầu: {formatDisplayDate(rental.startDate)}</div>
            <div>Trả: {formatDisplayDate(rental.returnDate)}</div>
            {rental.secondStyleName && (
              <div>
                Style phụ: <span className="text-foreground">{rental.secondStyleName}</span>
              </div>
            )}
          </div>
          <div className="mt-3">
            <StatusBadge status={rental.status} />
          </div>
          {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {rental.productId ? (
            <Link
              to="/products/$id"
              params={{ id: rental.productId }}
              className="tracking-luxe inline-flex rounded-full border border-foreground px-4 py-2 text-[11px] transition hover:bg-foreground hover:text-background"
            >
              Xem chi tiết
            </Link>
          ) : (
            <Link
              to="/catalog"
              className="tracking-luxe inline-flex rounded-full border border-foreground px-4 py-2 text-[11px] transition hover:bg-foreground hover:text-background"
            >
              Xem chi tiết
            </Link>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={handleReturn}
            className="tracking-luxe rounded-full border border-border px-4 py-2 text-[11px] transition hover:border-foreground disabled:opacity-50"
          >
            {busy ? "Đang trả…" : "Trả đồ"}
          </button>
        </div>
      </div>
    </div>
  );
}

function WishlistCard({ item }: { item: ReturnType<typeof useWardrobe>["wishlist"][number] }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRemove = async () => {
    setBusy(true);
    setError(null);
    const result = await removeWishlist(item.id);
    setBusy(false);
    if (!result.ok) setError(result.error ?? "Không xoá được");
  };

  return (
    <div className="border border-border bg-background">
      <img src={item.image} alt={item.productName} className="aspect-[4/5] w-full object-cover" />
      <div className="p-5">
        <div className="font-display text-lg">{item.productName}</div>
        <div className="mt-2 text-xs text-muted-foreground">
          Size: {item.availableSizes.length ? item.availableSizes.join(", ") : "—"}
        </div>
        <div className="mt-3">
          <StatusBadge status={item.status} />
        </div>
        {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          {item.productId ? (
            <Link
              to="/rent/$id"
              params={{ id: item.productId }}
              className="tracking-luxe rounded-full border border-foreground bg-foreground px-4 py-2 text-[11px] text-background transition hover:bg-foreground/90"
            >
              Thuê ngay
            </Link>
          ) : (
            <Link
              to="/catalog"
              className="tracking-luxe rounded-full border border-foreground bg-foreground px-4 py-2 text-[11px] text-background transition hover:bg-foreground/90"
            >
              Xem tủ đồ
            </Link>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={handleRemove}
            className="tracking-luxe rounded-full border border-border px-4 py-2 text-[11px] transition hover:border-foreground disabled:opacity-50"
          >
            {busy ? "Đang xoá…" : "Xoá"}
          </button>
        </div>
      </div>
    </div>
  );
}

function SummaryItem({ k, v, large }: { k: string; v: string; large?: boolean }) {
  return (
    <div className="space-y-1">
      <div className="tracking-luxe text-xs text-sage-foreground">{k}</div>
      <div className={large ? "font-display text-2xl" : "text-lg"}>{v}</div>
    </div>
  );
}
