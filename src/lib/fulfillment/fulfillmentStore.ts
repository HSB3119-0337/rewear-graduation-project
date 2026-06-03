import { useSyncExternalStore } from "react";
import { stations } from "@/lib/data";
import type { DeliveryMethod, FulfillmentPayload, FulfillmentState } from "./types";

const STORAGE_KEY = "rewear_fulfillment_v1";

const empty: FulfillmentState = {
  method: null,
  shippingAddress: "",
  stationId: stations[0]?.id ?? null,
};

type Listener = () => void;
const listeners = new Set<Listener>();
let state: FulfillmentState = load();

function load(): FulfillmentState {
  if (typeof window === "undefined") return { ...empty };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...empty };
    const parsed = JSON.parse(raw) as FulfillmentState;
    return {
      method: parsed.method ?? null,
      shippingAddress: parsed.shippingAddress ?? "",
      stationId: parsed.stationId ?? stations[0]?.id ?? null,
    };
  } catch {
    return { ...empty };
  }
}

function persist() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

function emit() {
  for (const l of listeners) l();
}

function setState(updater: (s: FulfillmentState) => FulfillmentState) {
  state = updater(state);
  persist();
  emit();
}

function subscribe(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return state;
}

function getServerSnapshot(): FulfillmentState {
  return { ...empty };
}

export function useFulfillment() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function setDeliveryMethod(method: DeliveryMethod) {
  setState((s) => ({ ...s, method }));
}

export function setShippingAddress(address: string) {
  setState((s) => ({ ...s, shippingAddress: address }));
}

export function setStationId(stationId: string) {
  setState((s) => ({ ...s, stationId }));
}

export function validateFulfillment(s: FulfillmentState = state): string | null {
  if (!s.method) return "Vui lòng chọn hình thức nhận đồ.";
  if (s.method === "home_delivery") {
    const addr = s.shippingAddress.trim();
    if (!addr) return "Vui lòng nhập địa chỉ giao tận nhà.";
    if (addr.length < 10) return "Địa chỉ giao hàng quá ngắn — vui lòng nhập đầy đủ.";
  }
  if (s.method === "station_pickup") {
    if (!s.stationId) return "Vui lòng chọn REWEAR Station.";
  }
  return null;
}

export function toFulfillmentPayload(s: FulfillmentState = state): FulfillmentPayload {
  const station = stations.find((x) => x.id === s.stationId);
  if (s.method === "home_delivery") {
    return {
      deliveryMethod: "home_delivery",
      deliveryAddress: s.shippingAddress.trim(),
      stationId: null,
      stationName: null,
    };
  }
  return {
    deliveryMethod: "station_pickup",
    deliveryAddress: station ? `${station.name} — ${station.address}, ${station.district}` : null,
    stationId: s.stationId,
    stationName: station?.name ?? null,
  };
}
