import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { useAuth } from "@/lib/authContext";
import { remainingRentals, useWardrobe } from "@/lib/wardrobeStore";
import { RecommendedForYouSection } from "@/components/recommendations/RecommendedForYouSection";
import { TrendingRentalsSection } from "@/components/recommendations/TrendingRentalsSection";
import { WardrobeRecommendationsSection } from "@/components/recommendations/WardrobeRecommendationsSection";

export const Route = createFileRoute("/recommendations")({
  head: () => ({
    meta: [
      { title: "Gợi ý cho bạn — REWEAR" },
      {
        name: "description",
        content:
          "Gợi ý thuê đồ theo gu, xu hướng và lịch sử — hệ thống recommendation rule-based của REWEAR.",
      },
    ],
  }),
  component: RecommendationsPage,
});

function RecommendationsPage() {
  const { user } = useAuth();
  const wardrobe = useWardrobe();
  const credits = remainingRentals(wardrobe);

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <div className="mx-auto max-w-7xl px-6 py-14">
        <span className="tracking-luxe text-sage-foreground">Recommendation</span>
        <h1 className="mt-2 font-display text-4xl md:text-5xl">Gợi ý cho bạn</h1>
        <p className="mt-4 max-w-2xl text-sm text-muted-foreground">
          Hệ thống gợi ý dựa trên quy tắc (rule-based): lịch sử thuê, wishlist, xu hướng và
          sở thích size/dịp. Không dùng AI — dễ kiểm soát và mở rộng sau này.
        </p>
        {!user && (
          <p className="mt-4 text-sm">
            <Link to="/login" search={{ redirect: "/recommendations" }} className="underline">
              Đăng nhập
            </Link>{" "}
            để xem gợi ý cá nhân hóa, hoặc xem xu hướng bên dưới.
          </p>
        )}
      </div>

      {user && <RecommendedForYouSection userId={user.id} />}
      <TrendingRentalsSection />

      {user && (
        <WardrobeRecommendationsSection userId={user.id} remainingCredits={credits} />
      )}

      <section className="mx-auto max-w-7xl px-6 pb-20">
        <div className="border border-border bg-cream/50 p-6 sm:p-8">
          <h2 className="font-display text-2xl">Gợi ý ở đâu khác?</h2>
          <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
            <li>
              <strong className="text-foreground">Trang sản phẩm</strong> — Món tương tự &amp;
              Hoàn thiện outfit (khi đã đăng nhập).
            </li>
            <li>
              <strong className="text-foreground">Quy trình thuê</strong> — Có sẵn cho ngày bạn
              chọn (bước 1).
            </li>
            <li>
              <Link to="/catalog" className="text-foreground underline">
                Khám phá tủ đồ
              </Link>{" "}
              — lọc thủ công theo dịp, size, brand.
            </li>
          </ul>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
