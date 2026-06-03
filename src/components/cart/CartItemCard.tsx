import { useState } from "react";
import { ONE_TIME_DEPOSIT_VND } from "@/lib/checkout/types";
import { formatVnd } from "@/lib/data";
import type { RentalCartItem } from "@/lib/cart/types";
import { removeFromCart, updateCartItem } from "@/lib/cart/cartStore";

type Props = {
  item: RentalCartItem;
  includedInPackage?: boolean;
  hidePrice?: boolean;
};

function formatDate(iso: string | null) {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

export function CartItemCard({ item, includedInPackage, hidePrice }: Props) {
  const [editing, setEditing] = useState(false);
  const [eventDate, setEventDate] = useState(item.eventDate ?? "");
  const [startDate, setStartDate] = useState(item.rentalStartDate ?? "");
  const [returnDate, setReturnDate] = useState(item.rentalReturnDate ?? "");
  const [size, setSize] = useState(item.selectedSize);

  const saveDates = async () => {
    await updateCartItem(item.id, {
      eventDate: eventDate || null,
      rentalStartDate: startDate || null,
      rentalReturnDate: returnDate || null,
      selectedSize: size,
    });
    setEditing(false);
  };

  const linePrice =
    item.rentalType === "One-time Rental" ? item.price + ONE_TIME_DEPOSIT_VND : item.price;

  return (
    <article className="flex gap-3 border border-border bg-background/80 p-3">
      <img src={item.productImage} alt="" className="h-36 w-28 shrink-0 object-cover sm:h-40 sm:w-32" />
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-display text-base leading-tight">{item.productName}</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          {item.rentalType === "Subscription" ? "Gói thuê" : "Thuê lẻ"} · Size {item.selectedSize}
          {item.backupSize ? ` / ${item.backupSize}` : ""}
        </p>
        {item.needsDate ? (
          <p className="mt-1 text-xs text-amber-800">Cần chọn ngày thuê</p>
        ) : (
          <p className="mt-1 text-xs text-muted-foreground">
            {formatDate(item.eventDate)} · {formatDate(item.rentalStartDate)} →{" "}
            {formatDate(item.rentalReturnDate)}
          </p>
        )}
        {!hidePrice && (
          <p className="mt-2 text-sm font-medium">
            {includedInPackage ? (
              <span className="text-sage-foreground">Trong gói</span>
            ) : (
              formatVnd(linePrice)
            )}
          </p>
        )}
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setEditing((e) => !e)}
            className="tracking-luxe text-[10px] underline"
          >
            {editing ? "Đóng" : "Chỉnh sửa"}
          </button>
          <button
            type="button"
            onClick={() => void removeFromCart(item.id)}
            className="tracking-luxe text-[10px] text-destructive underline"
          >
            Xóa
          </button>
        </div>
        {editing && (
          <div className="mt-3 space-y-2 border-t border-border pt-3">
            <label className="block text-xs">
              Size
              <input
                value={size}
                onChange={(e) => setSize(e.target.value)}
                className="mt-1 w-full border-b border-border bg-transparent py-1"
              />
            </label>
            <label className="block text-xs">
              Ngày sự kiện
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="mt-1 w-full border-b border-border bg-transparent py-1"
              />
            </label>
            <label className="block text-xs">
              Bắt đầu
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 w-full border-b border-border bg-transparent py-1"
              />
            </label>
            <label className="block text-xs">
              Trả
              <input
                type="date"
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
                className="mt-1 w-full border-b border-border bg-transparent py-1"
              />
            </label>
            <button
              type="button"
              onClick={() => void saveDates()}
              className="tracking-luxe rounded-full border border-foreground px-3 py-1 text-[10px]"
            >
              Lưu
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
