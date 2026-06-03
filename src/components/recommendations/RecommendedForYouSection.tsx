import { useEffect, useState } from "react";
import { type Product } from "@/lib/data";
import { fetchRecommendedForYou } from "@/lib/recommendations";
import { RecommendationSection } from "./RecommendationSection";

type Props = {
  userId?: string | null;
  limit?: number;
};

export function RecommendedForYouSection({ userId, limit = 8 }: Props) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);

    if (!userId) {
      setProducts([]);
      setLoading(false);
      return () => ctrl.abort();
    }

    fetchRecommendedForYou(userId, limit)
      .then(({ products: rows, fallback: fb }) => {
        setProducts(rows);
        setFallback(fb);
      })
      .catch(() => setProducts([]))
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
  }, [userId, limit]);

  if (!userId) return null;

  return (
    <RecommendationSection
      eyebrow="Dành cho bạn"
      title="Gợi ý theo gu của bạn"
      subtitle={
        fallback
          ? "Chưa đủ dữ liệu — đang hiển thị xu hướng phổ biến."
          : "Dựa trên lịch sử thuê, wishlist và sở thích của bạn."
      }
      products={products}
      loading={loading}
    />
  );
}
