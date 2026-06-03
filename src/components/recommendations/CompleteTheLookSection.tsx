import { useEffect, useState } from "react";
import { type Product } from "@/lib/data";
import { fetchCompleteLook } from "@/lib/recommendations";
import { RecommendationSection } from "./RecommendationSection";

type Props = {
  productId: string;
};

export function CompleteTheLookSection({ productId }: Props) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    fetchCompleteLook(productId)
      .then(setProducts)
      .catch(() => setProducts([]))
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
  }, [productId]);

  return (
    <RecommendationSection
      eyebrow="Phối đồ"
      title="Hoàn thiện outfit"
      subtitle="Túi, giày hoặc phụ kiện gợi ý để phối cùng món bạn chọn."
      products={products}
      loading={loading}
      emptyMessage="Chưa có phụ kiện gợi ý — thử xem các món khác trong tủ đồ."
    />
  );
}
