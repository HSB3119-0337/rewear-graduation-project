import { useEffect, useState } from "react";
import { type Product } from "@/lib/data";
import { fetchSimilarItems } from "@/lib/recommendations";
import { RecommendationSection } from "./RecommendationSection";

type Props = {
  productId: string;
  userId?: string | null;
};

export function SimilarItemsSection({ productId, userId }: Props) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    fetchSimilarItems(productId, userId)
      .then(setProducts)
      .catch(() => setProducts([]))
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
  }, [productId, userId]);

  return (
    <RecommendationSection
      eyebrow="Gợi ý"
      title="Món tương tự"
      subtitle="Cùng phong cách, dịp và size phù hợp với món bạn đang xem."
      products={products}
      loading={loading}
      emptyMessage="Chưa có món tương tự — khám phá thêm tại tủ đồ."
    />
  );
}
