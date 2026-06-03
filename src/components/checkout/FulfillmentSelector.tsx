"use client";

import { stations } from "@/lib/data";
import {
  setDeliveryMethod,
  setShippingAddress,
  setStationId,
  useFulfillment,
} from "@/lib/fulfillment/fulfillmentStore";

type Props = {
  compact?: boolean;
};

export function FulfillmentSelector({ compact }: Props) {
  const fulfillment = useFulfillment();

  return (
    <div className={`space-y-4 ${compact ? "" : "border border-border bg-cream/30 p-4"}`}>
      <div>
        <p className="tracking-luxe text-xs text-sage-foreground">Nhận đồ</p>
        {!compact && (
          <p className="mt-1 text-xs text-muted-foreground">
            Chưa có địa chỉ lưu — chọn giao tận nhà hoặc lấy tại Station.
          </p>
        )}
      </div>

      <div className="grid gap-2">
        <MethodCard
          active={fulfillment.method === "home_delivery"}
          title="Giao tận nhà"
          desc="Shipper REWEAR giao trong nội thành Hà Nội"
          onSelect={() => setDeliveryMethod("home_delivery")}
        />
        <MethodCard
          active={fulfillment.method === "station_pickup"}
          title="Lấy tại REWEAR Station"
          desc="Nhận tại quán cafe đối tác — miễn phí"
          onSelect={() => setDeliveryMethod("station_pickup")}
        />
      </div>

      {fulfillment.method === "home_delivery" && (
        <label className="block text-sm">
          <span className="tracking-luxe text-xs text-muted-foreground">Địa chỉ giao hàng</span>
          <textarea
            value={fulfillment.shippingAddress}
            onChange={(e) => setShippingAddress(e.target.value)}
            rows={3}
            placeholder="Số nhà, đường, quận, Hà Nội..."
            className="mt-2 w-full resize-none border border-border bg-background px-3 py-2 text-sm outline-none focus:border-foreground"
          />
        </label>
      )}

      {fulfillment.method === "station_pickup" && (
        <label className="block text-sm">
          <span className="tracking-luxe text-xs text-muted-foreground">Chọn Station</span>
          <select
            value={fulfillment.stationId ?? ""}
            onChange={(e) => setStationId(e.target.value)}
            className="mt-2 w-full border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-foreground"
          >
            {stations.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} · {s.district} — {s.address}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}

function MethodCard({
  active,
  title,
  desc,
  onSelect,
}: {
  active: boolean;
  title: string;
  desc: string;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full border px-4 py-3 text-left transition ${
        active ? "border-foreground bg-foreground/5" : "border-border hover:border-foreground/50"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium">{title}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{desc}</p>
        </div>
        <span
          className={`tracking-luxe mt-0.5 shrink-0 rounded-full border px-2 py-0.5 text-[10px] ${
            active ? "border-foreground bg-foreground text-background" : "border-border"
          }`}
        >
          {active ? "Đã chọn" : "Chọn"}
        </span>
      </div>
    </button>
  );
}
