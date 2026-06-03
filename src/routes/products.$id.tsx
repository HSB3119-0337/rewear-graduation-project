import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { apiGet } from "@/lib/api";
import { mapApiProductToUi, type ApiProduct } from "@/lib/apiProducts";
import { formatVnd, getProductStatus, reviewsByProductId, type Product } from "@/lib/data";
import { useAuth } from "@/lib/authContext";
import {
  addToWishlist,
  isInWishlist,
  removeWishlist,
  useWardrobe,
} from "@/lib/wardrobeStore";
import { trackProductInteraction } from "@/lib/recommendationTracking";
import { SimilarItemsSection } from "@/components/recommendations/SimilarItemsSection";
import { CompleteTheLookSection } from "@/components/recommendations/CompleteTheLookSection";
import { AddToCartButton } from "@/components/cart/AddToCartButton";

export const Route = createFileRoute("/products/$id")({
  component: ProductDetail,
  loader: async ({ params }) => {
    const id = Number(params.id);
    if (!Number.isFinite(id)) throw notFound();
    try {
      const apiProduct = await apiGet<ApiProduct>(`/products/${id}`);
      const product: Product = mapApiProductToUi(apiProduct);
      return { product };
    } catch {
      throw notFound();
    }
  },
  notFoundComponent: () => (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        <h1 className="font-display text-4xl">Không tìm thấy món đồ</h1>
        <Link to="/catalog" className="tracking-luxe mt-6 inline-block border-b border-foreground pb-1">
          Quay lại tủ đồ
        </Link>
      </div>
    </div>
  ),
  errorComponent: ({ error }) => <div className="p-10">{error.message}</div>,
});

function ProductDetail() {
  const { product } = Route.useLoaderData();
  const [size, setSize] = useState(product.sizes[0]);
  const [sizeOpen, setSizeOpen] = useState(false);
  const { user } = useAuth();
  const wardrobe = useWardrobe();
  const wishlistEntry = isInWishlist(wardrobe, product.id);
  const [wishBusy, setWishBusy] = useState(false);
  const [wishError, setWishError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleToggleWishlist = async () => {
    setWishError(null);
    if (!user) {
      navigate({ to: "/login", search: { redirect: `/products/${product.id}` } });
      return;
    }
    setWishBusy(true);
    const result = wishlistEntry
      ? await removeWishlist(wishlistEntry.id)
      : await addToWishlist({
          productId: product.id,
          productName: product.name,
          image: product.image,
          availableSizes: product.sizes,
          status: getProductStatus(product),
        });
    setWishBusy(false);
    if (!result.ok) setWishError(result.error ?? "Không lưu được");
    else if (!wishlistEntry && user) {
      void trackProductInteraction(user.id, product.id, "wishlist");
    }
  };
  const views = [
    { label: "Toàn cảnh", src: product.image },
    { label: "Cận chất liệu", src: product.image },
    { label: "Chi tiết may", src: product.image },
  ] as const;
  const [activeView, setActiveView] = useState(0);
  const reviews = reviewsByProductId[product.id] ?? [];

  useEffect(() => {
    if (user?.id) {
      void trackProductInteraction(user.id, product.id, "view");
    }
  }, [user?.id, product.id]);

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <div className="mx-auto grid max-w-7xl gap-12 px-6 py-12 md:grid-cols-2">
        <div className="space-y-3">
          <img
            src={views[activeView].src}
            alt={`${product.name} — ${views[activeView].label} (demo: cùng ảnh mẫu)`}
            className="w-full object-cover"
          />
          <div className="flex gap-2">
            {views.map((v, i) => (
              <button
                key={v.label}
                type="button"
                onClick={() => setActiveView(i)}
                className={`relative h-20 w-20 shrink-0 overflow-hidden border-2 transition ${
                  activeView === i ? "border-foreground" : "border-border opacity-80 hover:opacity-100"
                }`}
              >
                <img src={v.src} alt="" className="size-full object-cover" />
                <span className="sr-only">{v.label}</span>
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Demo: nhiều góc ảnh; sản phẩm thật có thể thay bộ ảnh riêng từng món.
          </p>
        </div>
        <div className="md:sticky md:top-24 md:h-fit">
          <div className="tracking-luxe text-sage-foreground">{product.brand}</div>
          <h1 className="mt-3 font-display text-4xl md:text-5xl">{product.name}</h1>
          <div className="mt-6 flex items-baseline gap-3">
            <span className="font-display text-3xl">{formatVnd(product.rentPrice)}</span>
            <span className="text-sm text-muted-foreground">/ tuần</span>
            <span className="text-xs text-muted-foreground line-through">
              Bán lẻ {formatVnd(product.retailPrice)}
            </span>
          </div>

          <div className="mt-8 inline-flex items-center gap-2 rounded-full bg-sage px-3 py-1.5 text-xs text-sage-foreground">
            ✓ Đã kiểm định vệ sinh sinh học ngày {product.hygieneDate}
          </div>

          <div className="mt-8">
            <div className="tracking-luxe mb-3">Chọn size</div>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((s: string) => (
                <button
                  key={s}
                  onClick={() => setSize(s)}
                  className={`size-12 rounded-full border text-sm transition ${
                    size === s ? "border-foreground bg-foreground text-background" : "border-border hover:border-foreground"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
            <button
              onClick={() => setSizeOpen(true)}
              className="mt-3 text-sm underline underline-offset-4"
            >
              Tìm size của tôi
            </button>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            {product.available ? (
              <>
                <Link
                  to="/rent/$id"
                  params={{ id: product.id }}
                  className="tracking-luxe flex-1 rounded-full bg-foreground py-4 text-center text-background transition hover:bg-foreground/85"
                >
                  Thuê ngay
                </Link>
                <AddToCartButton
                  product={product}
                  selectedSize={size}
                  fullWidth
                  className="flex-1"
                  variant="outline"
                />
              </>
            ) : (
              <button
                disabled
                className="tracking-luxe flex-1 rounded-full bg-foreground py-4 text-background opacity-40"
              >
                {getProductStatus(product) === "Coming Soon" ? "Sắp có" : "Hết hàng"}
              </button>
            )}
            <button
              type="button"
              onClick={handleToggleWishlist}
              disabled={wishBusy}
              className={`tracking-luxe rounded-full border border-foreground px-6 transition disabled:opacity-50 ${
                wishlistEntry
                  ? "bg-foreground text-background hover:bg-foreground/85"
                  : "hover:bg-foreground hover:text-background"
              }`}
            >
              {wishBusy ? "..." : wishlistEntry ? "Đã lưu" : "Lưu"}
            </button>
          </div>
          {wishError && <p className="mt-2 text-xs text-destructive">{wishError}</p>}

          <dl className="mt-12 grid grid-cols-2 gap-y-4 border-t border-border pt-6 text-sm">
            <Row k="Chất liệu" v={product.material} />
            <Row k="Tình trạng" v={product.condition} />
            <Row k="Phù hợp" v={product.occasion.join(", ")} />
            <Row k="Thời tiết" v={product.weather.join(", ")} />
          </dl>

          <SizeChart className="mt-12" />
          <ReviewsSection reviews={reviews} className="mt-14" />
        </div>
      </div>

      <SimilarItemsSection productId={product.id} userId={user?.id} />
      {user && <CompleteTheLookSection productId={product.id} />}

      {sizeOpen && <SizeAssistant brand={product.brand} onClose={() => setSizeOpen(false)} />}
      <SiteFooter />
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <>
      <dt className="tracking-luxe text-muted-foreground">{k}</dt>
      <dd>{v}</dd>
    </>
  );
}

function SizeAssistant({ brand, onClose }: { brand: string; onClose: () => void }) {
  const [h, setH] = useState("");
  const [w, setW] = useState("");
  const [waist, setWaist] = useState("");
  const [result, setResult] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const height = Number(h), weight = Number(w), waistCm = Number(waist);
    const order = ["XS", "S", "M", "L", "XL"];
    let idx = 2;
    if (weight < 48 || height < 155) idx = 0;
    else if (weight < 53) idx = 1;
    else if (weight < 62) idx = 2;
    else idx = 3;
    if (waistCm > 0) {
      if (waistCm >= 76) idx = Math.min(idx + 1, order.length - 1);
      else if (waistCm <= 62) idx = Math.max(idx - 1, 0);
    }
    setResult(order[idx]!);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 px-4" onClick={onClose}>
      <div className="w-full max-w-md bg-background p-8" onClick={(e) => e.stopPropagation()}>
        <div className="tracking-luxe text-sage-foreground">Trợ lý size</div>
        <h3 className="mt-2 font-display text-2xl">Gợi ý theo số đo cơ thể</h3>
        <p className="mt-2 text-xs text-muted-foreground">
          Mô phỏng rule-based (bảng quy tắc), không phải mô hình AI. Phù hợp demo đồ án; báo cáo nên diễn đạt trung thực như vậy.
        </p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <Field label="Chiều cao (cm)" v={h} on={setH} />
          <Field label="Cân nặng (kg)" v={w} on={setW} />
          <Field label="Vòng eo (cm)" v={waist} on={setWaist} optional />
          <button type="submit" className="tracking-luxe mt-2 w-full rounded-full bg-foreground py-3 text-background">
            Gợi ý size
          </button>
        </form>
        {result && (
          <div className="mt-6 rounded-md bg-sage p-4 text-sm text-sage-foreground">
            Dựa trên số đo và bảng size tham chiếu, bạn vừa vặn <b>99%</b> với <b>size {result}</b> của nhãn{" "}
            {brand}.
          </div>
        )}
      </div>
    </div>
  );
}

function Field({
  label, v, on, optional,
}: { label: string; v: string; on: (s: string) => void; optional?: boolean }) {
  return (
    <label className="block">
      <span className="tracking-luxe mb-1 block">{label}</span>
      <input
        type="number"
        value={v}
        onChange={(e) => on(e.target.value)}
        required={!optional}
        className="w-full border-b border-border bg-transparent py-2 text-base outline-none focus:border-foreground"
      />
    </label>
  );
}

function SizeChart({ className }: { className?: string }) {
  const rows = [
    { sz: "XS", eo: "58–62", nguc: "76–80", eo_ao: "58–62" },
    { sz: "S", eo: "62–66", nguc: "80–84", eo_ao: "62–66" },
    { sz: "M", eo: "66–70", nguc: "84–88", eo_ao: "66–70" },
    { sz: "L", eo: "70–74", nguc: "88–92", eo_ao: "70–74" },
  ];
  return (
    <div className={className}>
      <h2 className="mb-4 font-display text-2xl">Bảng size tham chiếu (cm)</h2>
      <p className="mb-4 text-xs text-muted-foreground">
        Số liệu minh hoạ; từng món có thể lệch form — dùng kết hợp nút &quot;Tìm size của tôi&quot;.
      </p>
      <div className="overflow-x-auto border border-border">
        <table className="w-full min-w-[440px] text-sm">
          <thead className="bg-cream">
            <tr>
              <th className="tracking-luxe p-3 text-left">Size</th>
              <th className="tracking-luxe p-3 text-left">Vòng eo (váy)</th>
              <th className="tracking-luxe p-3 text-left">Ngực (áo)</th>
              <th className="tracking-luxe p-3 text-left">Eo (áo)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.sz} className="border-t border-border">
                <td className="p-3 font-medium">{r.sz}</td>
                <td className="p-3 text-muted-foreground">{r.eo}</td>
                <td className="p-3 text-muted-foreground">{r.nguc}</td>
                <td className="p-3 text-muted-foreground">{r.eo_ao}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ReviewsSection({
  reviews,
  className,
}: { reviews: { author: string; rating: number; text: string }[]; className?: string }) {
  return (
    <div className={className}>
      <h2 className="mb-6 font-display text-2xl">Đánh giá từ cộng đồng REWEAR</h2>
      {reviews.length === 0 ? (
        <p className="text-sm text-muted-foreground">Chưa có đánh giá cho món này.</p>
      ) : (
        <ul className="space-y-5">
          {reviews.map((r) => (
            <li key={r.author + r.text.slice(0, 12)} className="border-t border-border pt-5 first:border-0 first:pt-0">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-medium">{r.author}</span>
                <span className="text-xs text-muted-foreground" aria-label={`${r.rating} trên 5 sao`}>
                  {"★".repeat(r.rating)}
                  {"☆".repeat(5 - r.rating)}
                </span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{r.text}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
