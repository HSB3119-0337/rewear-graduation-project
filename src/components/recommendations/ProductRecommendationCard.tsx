import { Link } from "@tanstack/react-router";
import { formatVnd, getProductStatus, type Product } from "@/lib/data";

const statusBadge: Record<string, string> = {
  Available: "bg-sage text-sage-foreground",
  Rented: "bg-foreground/90 text-background",
  "Coming Soon": "bg-background text-foreground border border-foreground/30",
};

type Props = {
  product: Product;
  compact?: boolean;
};

export function ProductRecommendationCard({ product, compact }: Props) {
  const status = getProductStatus(product);

  return (
    <article className={`group shrink-0 ${compact ? "w-[200px] sm:w-[220px]" : ""}`}>
      <Link
        to="/products/$id"
        params={{ id: product.id }}
        className="relative block overflow-hidden bg-muted"
      >
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          className={`w-full object-cover transition duration-500 group-hover:scale-105 ${
            compact ? "aspect-[3/4]" : "aspect-[4/5]"
          }`}
        />
        <div className="absolute left-2 top-2 flex flex-wrap gap-1.5">
          <span className="tracking-luxe rounded-full bg-background/90 px-2 py-0.5 text-[10px]">
            {product.brand}
          </span>
          <span
            className={`tracking-luxe rounded-full px-2 py-0.5 text-[10px] ${statusBadge[status] ?? "bg-background/90"}`}
          >
            {status}
          </span>
        </div>
      </Link>
      <div className="mt-3">
        <Link to="/products/$id" params={{ id: product.id }}>
          <h3 className={`font-display leading-tight ${compact ? "text-base" : "text-lg"}`}>
            {product.name}
          </h3>
        </Link>
        <p className="mt-1 text-xs text-muted-foreground">
          {formatVnd(product.rentPrice)} / tuần
        </p>
      </div>
    </article>
  );
}
