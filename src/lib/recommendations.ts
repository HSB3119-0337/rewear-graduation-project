import { apiGet } from "@/lib/api";
import { mapApiProductToUi, type ApiProduct } from "@/lib/apiProducts";
import { type Product } from "@/lib/data";

export type RecommendationItem = {
  product: ApiProduct;
  score: number;
};

export type RecommendationResponse = {
  items: RecommendationItem[];
  fallback?: boolean;
  selectedDate?: string;
  remainingCredits?: number | null;
  message?: string | null;
};

function toUiItems(data: RecommendationResponse): Product[] {
  return data.items.map((item) => mapApiProductToUi(item.product));
}

function queryString(params: Record<string, string | number | undefined | null>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v != null && v !== "") q.set(k, String(v));
  }
  const s = q.toString();
  return s ? `?${s}` : "";
}

export async function fetchRecommendedForYou(userId?: string | null, limit = 8) {
  const data = await apiGet<RecommendationResponse>(
    `/recommendations/for-you${queryString({ userId, limit })}`,
  );
  return { products: toUiItems(data), fallback: data.fallback ?? false };
}

export async function fetchSimilarItems(
  productId: string,
  userId?: string | null,
  limit = 8,
) {
  const data = await apiGet<RecommendationResponse>(
    `/recommendations/similar/${productId}${queryString({ userId, limit })}`,
  );
  return toUiItems(data);
}

export async function fetchCompleteLook(productId: string, limit = 6) {
  const data = await apiGet<RecommendationResponse>(
    `/recommendations/complete-look/${productId}${queryString({ limit })}`,
  );
  return toUiItems(data);
}

export async function fetchTrendingRentals(limit = 8) {
  const data = await apiGet<RecommendationResponse>(
    `/recommendations/trending${queryString({ limit })}`,
  );
  return { products: toUiItems(data), fallback: data.fallback ?? false };
}

export async function fetchAvailableForDate(
  selectedDate: string,
  userId?: string | null,
  limit = 8,
) {
  const data = await apiGet<RecommendationResponse>(
    `/recommendations/available${queryString({ date: selectedDate, userId, limit })}`,
  );
  return toUiItems(data);
}

export async function fetchWardrobeRecommendations(
  userId: string,
  remainingCredits?: number,
  limit = 8,
) {
  const data = await apiGet<RecommendationResponse>(
    `/recommendations/wardrobe${queryString({ userId, remainingCredits, limit })}`,
  );
  return {
    products: toUiItems(data),
    message: data.message ?? null,
    fallback: data.fallback ?? false,
  };
}
