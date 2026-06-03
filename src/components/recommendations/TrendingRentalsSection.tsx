import { useEffect, useState } from "react";
import { type Product } from "@/lib/data";
import { fetchTrendingRentals } from "@/lib/recommendations";
import { RecommendationSection } from "./RecommendationSection";

type Props = {
  limit?: number;
};

export function TrendingRentalsSection({ limit = 8 }: Props) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    fetchTrendingRentals(limit)
      .then(({ products: rows, fallback: fb }) => {
        setProducts(rows);
        setFallback(fb);
      })
      .catch(() => setProducts([]))
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
  }, [limit]);

  return (
    <RecommendationSection
      eyebrow="Xu hướng"
      title="Đang được thuê nhiều"
      subtitle={
        fallback
          ? "Dựa trên sản phẩm mới nhất — tương tác người dùng sẽ làm gợi ý chính xác hơn."
          : "Dựa trên lượt xem, wishlist và lịch sử thuê."
      }
      products={products}
      loading={loading}
    />
  );
}
