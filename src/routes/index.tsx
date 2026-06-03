import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import heroImg from "@/assets/hero-model.jpg";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ProductCard } from "@/components/ProductCard";
import { apiGet } from "@/lib/api";
import { mapApiProductToUi, type ApiProduct } from "@/lib/apiProducts";
import { products, type Product } from "@/lib/data";
import { fetchRandomProductsFromSupabase } from "@/lib/supabaseProducts";
import { useAuth } from "@/lib/authContext";
import { RecommendedForYouSection } from "@/components/recommendations/RecommendedForYouSection";
import { TrendingRentalsSection } from "@/components/recommendations/TrendingRentalsSection";

export const Route = createFileRoute("/")({
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <Hero />
      <StyleGroups />
      <Featured />
      <HomeRecommendations />
      <Steps />
      <Benefits />
      <SiteFooter />
    </div>
  );
}

const styleGroups = [
  {
    key: "PRO-OFFICE",
    name: "Professional Chic",
    desc: "Thanh lịch, quyền lực cho môi trường công sở",
    target: "Phụ nữ 24-40 tuổi",
    color: "text-sage-foreground",
  },
  {
    key: "PRO-EVENT",
    name: "Modern Feminine",
    desc: "Nữ tính, sang trọng cho các dịp đặc biệt",
    target: "Cả 2 tệp khách hàng",
    color: "text-rose-600",
  },
  {
    key: "GO-TRENDY",
    name: "Gen Z Trendsetter",
    desc: "Bắt trend TikTok/Pinterest, năng động",
    target: "Sinh viên 18-23 tuổi",
    color: "text-blue-500",
  },
  {
    key: "LOCAL-VIBE",
    name: "Hanoi Heritage",
    desc: "Cổ điển, hoài niệm, phù hợp phố cổ",
    target: "Khách du lịch & Chụp ảnh",
    color: "text-amber-600",
  },
];

function StyleGroups() {
  return (
    <section className="mx-auto max-w-7xl px-6 py-20">
      <div className="mb-10 flex items-end justify-between">
        <div>
          <span className="tracking-luxe text-sage-foreground">4 nhóm phong cách</span>
          <h2 className="mt-2 font-display text-4xl md:text-5xl">Chọn tủ đồ của bạn</h2>
        </div>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {styleGroups.map((g) => (
          <Link
            key={g.key}
            to="/catalog"
            search={{ style: g.key.replace("-", "_") }}
            className="p-8 border border-border rounded-2xl hover:border-foreground hover:bg-foreground/5 transition group"
          >
            <div className={`font-display text-2xl ${g.color}`}>{g.key}</div>
            <h3 className="mt-4 font-display text-2xl group-hover:underline">{g.name}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{g.desc}</p>
            <p className="mt-4 text-xs tracking-luxe">{g.target}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

function Hero() {
  return (
    <section className="relative">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 pt-12 pb-24 md:grid-cols-2 md:items-center md:pt-20">
        <div className="order-2 md:order-1">
          <span className="tracking-luxe text-sage-foreground">Tủ đồ xoay vòng · Hà Nội</span>
          <h1 className="mt-6 font-display text-4xl leading-[1.05] md:text-7xl">
            Mặc đẹp hơn,<br />mua ít đi.
          </h1>
          <p className="mt-6 max-w-md text-base text-muted-foreground">
            REWEAR mang đến tủ đồ thuê theo gói tháng từ các local brand Việt — đã kiểm định vệ sinh,
            nhận đồ ngay tại quán cafe gần bạn.
          </p>
          <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:flex-wrap">
            <Link
              to="/catalog"
              className="tracking-luxe w-full rounded-full bg-foreground px-7 py-3.5 text-center text-background transition hover:bg-foreground/85 sm:w-auto"
            >
              Khám phá tủ đồ
            </Link>
            <Link
              to="/find-outfit"
              className="tracking-luxe w-full rounded-full border border-foreground px-7 py-3.5 text-center transition hover:bg-foreground hover:text-background sm:w-auto"
            >
              Tìm outfit phù hợp
            </Link>
            <Link
              to="/hygiene"
              className="tracking-luxe w-full rounded-full border border-border px-7 py-3.5 text-center text-foreground/90 transition hover:border-foreground hover:bg-foreground/5 sm:w-auto"
            >
              Quy trình vệ sinh
            </Link>
          </div>
          <div className="mt-12 grid grid-cols-3 gap-6 border-t border-border pt-8">
            <Stat n="200+" l="Mẫu đồ" />
            <Stat n="12" l="Local brand" />
            <Stat n="4" l="REWEAR Station" />
          </div>
        </div>
        <div className="order-1 md:order-2">
          <div className="relative overflow-hidden">
            <img
              src={heroImg}
              alt="REWEAR — phụ nữ mặc bộ blazer linen"
              width={1600}
              height={1920}
              className="w-full object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function Stat({ n, l }: { n: string; l: string }) {
  return (
    <div>
      <div className="font-display text-3xl">{n}</div>
      <div className="tracking-luxe mt-1 text-muted-foreground">{l}</div>
    </div>
  );
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

type FeaturedState = "loading" | "loaded" | "empty";

function Featured() {
  const [rows, setRows] = useState<Product[]>([]);
  const [status, setStatus] = useState<FeaturedState>("loading");

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      // 1. Thử Supabase trước (luôn sẵn, không cold start)
      const sbRows = await fetchRandomProductsFromSupabase(4);
      if (!cancelled && sbRows.length > 0) {
        setRows(sbRows);
        setStatus("loaded");
        return;
      }

      // 2. Fallback: backend API (Render)
      try {
        const ctrl = new AbortController();
        const apiRows = await apiGet<ApiProduct[]>("/products", { signal: ctrl.signal });
        if (!cancelled && apiRows.length > 0) {
          setRows(shuffle(apiRows.map(mapApiProductToUi)).slice(0, 4));
          setStatus("loaded");
          return;
        }
      } catch {
        // API không khả dụng
      }

      // Không có data thật → ẩn section
      if (!cancelled) setStatus("empty");
    };
    void run();
    return () => { cancelled = true; };
  }, []);

  if (status === "empty") return null;

  return (
    <section className="mx-auto max-w-7xl px-6 py-20">
      <div className="mb-10 flex items-end justify-between">
        <div>
          <span className="tracking-luxe text-sage-foreground">Tuần này</span>
          <h2 className="mt-2 font-display text-4xl md:text-5xl">Vừa lên kệ</h2>
        </div>
        <Link to="/catalog" className="tracking-luxe hidden border-b border-foreground pb-1 md:block">
          Xem tất cả →
        </Link>
      </div>
      {status === "loading" ? (
        <div className="grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="aspect-[4/5] w-full bg-muted" />
              <div className="mt-4 h-4 w-3/4 rounded bg-muted" />
              <div className="mt-2 h-3 w-1/2 rounded bg-muted" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-3 lg:grid-cols-4">
          {rows.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </section>
  );
}

function Steps() {
  const items = [
    { n: "01", t: "Chọn đồ", d: "Lọc theo dịp, thời tiết Hà Nội, brand và size — chọn outfit chỉ trong vài phút." },
    { n: "02", t: "Nhận & mặc", d: "Giao tận nơi hoặc nhận ngay tại REWEAR Station — quán cafe đối tác gần bạn." },
    { n: "03", t: "Đổi đồ / trả đồ", d: "Mặc xong gửi trả, hoặc đổi sang món mới nếu bạn đang dùng gói thuê bao." },
  ];
  return (
    <section className="bg-cream">
      <div className="mx-auto max-w-7xl px-6 py-24">
        <div className="mb-14 max-w-2xl">
          <span className="tracking-luxe text-sage-foreground">Quy trình</span>
          <h2 className="mt-2 font-display text-4xl md:text-5xl">Đơn giản và hiệu quả.</h2>
        </div>
        <div className="grid gap-10 md:grid-cols-3">
          {items.map((i) => (
            <div key={i.n} className="border-t border-foreground/30 pt-6">
              <div className="font-display text-5xl text-sage-foreground">{i.n}</div>
              <h3 className="mt-6 font-display text-2xl">{i.t}</h3>
              <p className="mt-3 text-sm text-muted-foreground">{i.d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function HomeRecommendations() {
  const { user } = useAuth();
  return (
    <div className="border-t border-border">
      <div className="mx-auto max-w-7xl px-6 pt-10">
        <Link
          to="/recommendations"
          className="tracking-luxe inline-flex items-center gap-2 border-b border-foreground pb-1 text-sm hover:text-sage-foreground"
        >
          Xem trang Gợi ý đầy đủ →
        </Link>
      </div>
      {user && <RecommendedForYouSection userId={user.id} />}
      <TrendingRentalsSection />
    </div>
  );
}

function Benefits() {
  const b = [
    { t: "Tiết kiệm 70%", d: "So với mua mới mỗi mùa. Mặc đồ hàng hiệu với chi phí một bữa brunch." },
    { t: "Đổi đồ linh hoạt", d: "Gói Pro cho phép đổi outfit mới mỗi tuần — không bao giờ lặp." },
    { t: "Kiểm định vệ sinh", d: "Mọi món đồ đều qua quy trình giặt sinh học và dán tem ngày kiểm định." },
  ];
  return (
    <section className="mx-auto max-w-7xl px-6 py-24">
      <div className="grid gap-12 md:grid-cols-3">
        {b.map((i) => (
          <div key={i.t}>
            <div className="h-px w-12 bg-foreground" />
            <h3 className="mt-6 font-display text-2xl">{i.t}</h3>
            <p className="mt-3 text-sm text-muted-foreground">{i.d}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
