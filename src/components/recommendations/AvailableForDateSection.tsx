import { useEffect, useState } from "react";
import { type Product } from "@/lib/data";
import { fetchAvailableForDate } from "@/lib/recommendations";
import { RecommendationSection } from "./RecommendationSection";

type Props = {
  selectedDate: string;
  userId?: string | null;
  excludeProductId?: string;
};

export function AvailableForDateSection({
  selectedDate,
  userId,
  excludeProductId,
}: Props) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!selectedDate || !/^\d{4}-\d{2}-\d{2}$/.test(selectedDate)) {
      setProducts([]);
      return;
    }

    const ctrl = new AbortController();
    setLoading(true);
    fetchAvailableForDate(selectedDate, userId)
      .then((rows) =>
        excludeProductId
          ? rows.filter((p) => p.id !== excludeProductId)
          : rows,
      )
      .catch(() => setProducts([]))
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
  }, [selectedDate, userId, excludeProductId]);

  if (!selectedDate) return null;

  return (
    <RecommendationSection
      eyebrow="Lịch thuê"
      title="Có sẵn cho ngày của bạn"
      subtitle={`Gợi ý món còn trống vào ${selectedDate.split("-").reverse().join("/")}.`}
      products={products}
      loading={loading}
      emptyMessage="Không còn món phù hợp cho ngày này — thử đổi ngày hoặc xem tủ đồ."
      layout="scroll"
    />
  );
}
