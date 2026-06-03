import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Filter, X } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ProductCard } from "@/components/ProductCard";
import { apiGet, getApiBaseUrl, getApiDeployHint } from "@/lib/api";
import { mapApiProductToUi, occasionValueByLabel, weatherValueByLabel, type ApiProduct } from "@/lib/apiProducts";
import { products as mockProducts, type Product } from "@/lib/data";

export const Route = createFileRoute("/catalog")({
  head: () => ({
    meta: [
      { title: "Tủ đồ — REWEAR" },
      { name: "description", content: "Khám phá tủ đồ REWEAR: lọc theo dịp, thời tiết Hà Nội, local brand và size." },
    ],
  }),
  component: Catalog,
});

const styleKeys = ["PRO_OFFICE", "PRO_EVENT", "GO_TRENDY", "LOCAL_VIBE"] as const;
const occasions = ["Đi làm", "Cafe", "Dự tiệc cưới", "Chụp ảnh kỷ yếu"] as const;
const weathers = ["Mùa hè", "Mùa đông", "Mùa nồm"] as const;
const brands = ["Libé", "Marc", "Dchic", "DCHIC", "PANTIO", "White Ant", "Lane JT", "Caffeine Studio", "Naked by V", "OnOn Made", "L Seoul", "Xéo Xọ", "Tiệm Thơ", "Sumire Store"] as const;
const sizes = ["XS", "S", "M", "L", "XL"] as const;
/** Tách riêng với "dịp" — lọc theo quận có REWEAR Station */
const stationDistricts = ["Cầu Giấy", "Đống Đa", "Hai Bà Trưng", "Hoàn Kiếm"] as const;

function Catalog() {
  const search = Route.useSearch();
  const [style, setStyle] = useState<string | null>(null);
  const [occ, setOcc] = useState<string | null>(null);
  const [w, setW] = useState<string | null>(null);
  const [b, setB] = useState<string | null>(null);
  const [s, setS] = useState<string | null>(null);
  const [district, setDistrict] = useState<string | null>(null);
  const [inStock, setInStock] = useState(false);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [usingFallback, setUsingFallback] = useState(false);

  useEffect(() => {
    const nextStyle = typeof search.style === "string" ? search.style : null;
    setStyle(nextStyle);
  }, [search.style]);

  useEffect(() => {
    const ctrl = new AbortController();
    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (style) params.set("styleKey", style);
        if (occ) params.set("occasion", occasionValueByLabel[occ] ?? occ);
        if (w) params.set("weather", weatherValueByLabel[w] ?? w);
        if (b) params.set("brand", b);
        if (s) params.set("size", s);
        if (inStock) params.set("available", "true");

        const rows = await apiGet<ApiProduct[]>(`/products?${params.toString()}`, { signal: ctrl.signal });
        const mapped = rows.map(mapApiProductToUi);
        setItems(mapped);
        setUsingFallback(false);
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
        setError(e instanceof Error ? e.message : "FETCH_ERROR");
        setUsingFallback(true);
        setItems(mockProducts);
      } finally {
        setLoading(false);
      }
    };
    run();
    return () => ctrl.abort();
  }, [style, occ, w, b, s, inStock]);

  const filtered = useMemo(() => items, [items]);

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <div className="mx-auto max-w-7xl px-6 py-14">
        <div className="max-w-2xl">
          <span className="tracking-luxe text-sage-foreground">Tủ đồ</span>
          <h1 className="mt-2 font-display text-5xl">Tìm outfit của bạn</h1>
          <p className="mt-4 text-muted-foreground">
            Bộ lọc thông minh: <strong className="font-medium text-foreground">dịp</strong> và{" "}
            <strong className="font-medium text-foreground">khu vực Station</strong> được tách riêng để logic rõ ràng.
          </p>
          <button
            onClick={() => setShowMobileFilters(true)}
            className="mt-6 flex items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-sm md:hidden"
          >
            <Filter className="size-4" />
            Bộ lọc
          </button>
        </div>

        <div className="mt-8 grid gap-10 md:mt-12 md:grid-cols-[240px_1fr]">
          {/* Filters Sidebar */}
          <aside
            className={`fixed inset-0 z-50 overflow-y-auto bg-background p-6 transition-transform md:sticky md:top-24 md:block md:h-fit md:p-0 md:bg-transparent ${
              showMobileFilters ? "translate-x-0" : "-translate-x-full md:translate-x-0"
            }`}
          >
            <div className="mb-6 flex items-center justify-between md:hidden">
              <span className="font-display text-2xl">Bộ lọc</span>
              <button onClick={() => setShowMobileFilters(false)}>
                <X className="size-6" />
              </button>
            </div>
            <div className="space-y-8">
              <FilterGroup title="Nhóm phong cách" items={[...styleKeys]} value={style} onChange={setStyle} />
              <FilterGroup title="Dịp" items={[...occasions]} value={occ} onChange={setOcc} />
              <FilterGroup title="Khu vực Station" items={[...stationDistricts]} value={district} onChange={setDistrict} />
              <FilterGroup title="Thời tiết" items={[...weathers]} value={w} onChange={setW} />
              <FilterGroup title="Local brand" items={[...brands]} value={b} onChange={setB} />
              <FilterGroup title="Size" items={[...sizes]} value={s} onChange={setS} />
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={inStock}
                  onChange={(e) => setInStock(e.target.checked)}
                  className="size-4 accent-foreground"
                />
                Chỉ hiện món còn hàng
              </label>
            </div>
            
            <button 
              onClick={() => setShowMobileFilters(false)}
              className="mt-10 w-full rounded-full bg-foreground py-3 text-background md:hidden"
            >
              Áp dụng
            </button>
          </aside>

          <div>
            <div className="mb-6 flex items-center justify-between text-sm text-muted-foreground">
              <span>
                {loading ? "Đang tải..." : `${filtered.length} món`}
              </span>
              <button
                onClick={() => { setStyle(null); setOcc(null); setW(null); setB(null); setS(null); setDistrict(null); setInStock(false); }}
                className="tracking-luxe border-b border-foreground/40 pb-0.5 text-foreground"
              >
                Xoá lọc
              </button>
            </div>
            {usingFallback && (
              <div className="mb-6 rounded-md border border-border bg-background p-4 text-sm">
                <p className="font-medium text-foreground">Đang hiển thị sản phẩm mẫu</p>
                <p className="mt-1 text-muted-foreground">
                  Backend đang khởi động (Render Free cold start ~30 giây) — tải lại trang để xem sản phẩm thực.
                </p>
                {getApiDeployHint() && (
                  <p className="mt-2 text-xs text-muted-foreground">{getApiDeployHint()}</p>
                )}
              </div>
            )}
            {district && (
              <div className="mb-6 rounded-md border border-border bg-background p-4 text-sm text-muted-foreground">
                Bộ lọc Station đang là mô phỏng UI; backend chưa gắn sản phẩm theo Station nên hiện chưa lọc theo khu vực.
              </div>
            )}
            <div className="grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
            {filtered.length === 0 && (
              <p className="py-20 text-center text-muted-foreground">Không có món phù hợp. Thử bỏ bớt bộ lọc.</p>
            )}
          </div>
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}

function FilterGroup({
  title, items, value, onChange,
}: { title: string; items: string[]; value: string | null; onChange: (v: string | null) => void }) {
  return (
    <div>
      <div className="tracking-luxe mb-3">{title}</div>
      <div className="flex flex-wrap gap-2">
        {items.map((i) => {
          const active = value === i;
          return (
            <button
              key={i}
              onClick={() => onChange(active ? null : i)}
              className={`rounded-full border px-3 py-1.5 text-xs transition ${
                active
                  ? "border-foreground bg-foreground text-background"
                  : "border-border hover:border-foreground"
              }`}
            >
              {i}
            </button>
          );
        })}
      </div>
    </div>
  );
}
