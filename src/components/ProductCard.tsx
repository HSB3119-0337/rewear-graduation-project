import { Link } from "@tanstack/react-router";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { type Product, formatVnd, getProductStatus } from "@/lib/data";

const statusBadge: Record<string, string> = {
  Available: "bg-sage text-sage-foreground",
  Rented: "bg-foreground/90 text-background",
  "Coming Soon": "bg-background text-foreground border border-foreground/30",
};

export function ProductCard({ product }: { product: Product }) {
  const status = getProductStatus(product);
  const canRent = status === "Available";

  return (
    <div className="group block">
      <Link
        to="/products/$id"
        params={{ id: product.id }}
        className="relative block overflow-hidden bg-muted"
      >
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          className="aspect-[4/5] w-full object-cover transition duration-700 group-hover:scale-105"
          onError={(e) => {
            const t = e.currentTarget;
            t.onerror = null;
            t.style.display = "none";
            const ph = t.nextElementSibling as HTMLElement | null;
            if (ph) ph.style.display = "flex";
          }}
        />
        <div
          aria-hidden
          style={{ display: "none" }}
          className="aspect-[4/5] w-full flex-col items-center justify-center gap-2 bg-muted text-muted-foreground"
        >
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <path d="m21 15-5-5L5 21" />
          </svg>
          <span className="text-xs">Không có ảnh</span>
        </div>
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          <span className="tracking-luxe rounded-full bg-background/90 px-2.5 py-1 text-[10px]">
            {product.brand}
          </span>
          <span
            className={`tracking-luxe rounded-full px-2.5 py-1 text-[10px] ${statusBadge[status] ?? "bg-background/90"}`}
          >
            {status}
          </span>
        </div>
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
          <span className="tracking-luxe rounded-full bg-sage px-2.5 py-1 text-[10px] text-sage-foreground">
            ✓ Vệ sinh {product.hygieneDate}
          </span>
        </div>
      </Link>
      <div className="mt-4 flex items-start justify-between gap-3">
        <div>
          <Link to="/products/$id" params={{ id: product.id }}>
            <h3 className="font-display text-lg leading-tight">{product.name}</h3>
          </Link>
          <p className="mt-1 text-xs text-muted-foreground">
            Size {product.sizes.join(" · ")} · {product.condition}
          </p>
        </div>
        <div className="text-right">
          <div className="text-sm font-medium">{formatVnd(product.rentPrice)}</div>
          <div className="text-[11px] text-muted-foreground">/ tuần</div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {canRent ? (
          <>
            <Link
              to="/rent/$id"
              params={{ id: product.id }}
              className="tracking-luxe inline-flex items-center rounded-full bg-foreground px-4 py-2 text-[11px] text-background transition hover:bg-foreground/85"
            >
              Thuê ngay
            </Link>
            <AddToCartButton product={product} variant="outline" />
          </>
        ) : (
          <Link
            to="/products/$id"
            params={{ id: product.id }}
            className="tracking-luxe inline-flex items-center rounded-full border border-border px-4 py-2 text-[11px] hover:border-foreground"
          >
            Xem chi tiết
          </Link>
        )}
      </div>
    </div>
  );
}

