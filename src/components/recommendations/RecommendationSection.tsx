import type { ReactNode } from "react";
import { type Product } from "@/lib/data";
import { ProductRecommendationCard } from "./ProductRecommendationCard";

type Props = {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  products: Product[];
  loading?: boolean;
  emptyMessage?: string;
  layout?: "scroll" | "grid";
  children?: ReactNode;
};

export function RecommendationSection({
  eyebrow,
  title,
  subtitle,
  products,
  loading,
  emptyMessage = "Chưa có gợi ý phù hợp lúc này.",
  layout = "scroll",
  children,
}: Props) {
  return (
    <section className="mx-auto max-w-7xl px-6 py-14">
      <div className="mb-8 max-w-2xl">
        {eyebrow && (
          <span className="tracking-luxe text-sage-foreground">{eyebrow}</span>
        )}
        <h2 className="mt-2 font-display text-3xl md:text-4xl">{title}</h2>
        {subtitle && (
          <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
        )}
      </div>

      {loading && (
        <p className="text-sm text-muted-foreground">Đang tải gợi ý…</p>
      )}

      {!loading && products.length === 0 && (
        <p className="text-sm text-muted-foreground">{emptyMessage}</p>
      )}

      {!loading && products.length > 0 && layout === "scroll" && (
        <div className="-mx-6 flex gap-5 overflow-x-auto px-6 pb-2">
          {products.map((p) => (
            <ProductRecommendationCard key={p.id} product={p} compact />
          ))}
        </div>
      )}

      {!loading && products.length > 0 && layout === "grid" && (
        <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => (
            <ProductRecommendationCard key={p.id} product={p} />
          ))}
        </div>
      )}

      {children}
    </section>
  );
}
