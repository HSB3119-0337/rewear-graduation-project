import { useEffect, useState } from "react";
import { type Product } from "@/lib/data";
import { fetchWardrobeRecommendations } from "@/lib/recommendations";
import { RecommendationSection } from "./RecommendationSection";

type Props = {
  userId: string;
  remainingCredits: number;
};

export function WardrobeRecommendationsSection({ userId, remainingCredits }: Props) {
  const [products, setProducts] = useState<Product[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    fetchWardrobeRecommendations(userId, remainingCredits)
      .then(({ products: rows, message: msg }) => {
        setProducts(rows);
        setMessage(msg);
      })
      .catch(() => setProducts([]))
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
  }, [userId, remainingCredits]);

  return (
    <RecommendationSection
      eyebrow="Tủ đồ"
      title="Gợi ý từ lịch sử thuê"
      subtitle={message ?? "Outfit phù hợp với những món bạn đã mặc trước đây."}
      products={products}
      loading={loading}
      layout="grid"
    />
  );
}
