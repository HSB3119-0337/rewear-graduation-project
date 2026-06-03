export type DeliveryMethod = "home_delivery" | "station_pickup";

export type FulfillmentState = {
  method: DeliveryMethod | null;
  shippingAddress: string;
  stationId: string | null;
};

export type FulfillmentPayload = {
  deliveryMethod: DeliveryMethod;
  deliveryAddress: string | null;
  stationId: string | null;
  stationName: string | null;
};
