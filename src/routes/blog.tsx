import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import blogCircularFashion from "@/assets/blog/blog-circular-fashion.jpg";
import blogSmartSpending from "@/assets/blog/blog-smart-spending.jpg";
import blogSustainableCommunity from "@/assets/blog/blog-sustainable-community.jpg";

export const Route = createFileRoute("/blog")({
  head: () => ({
    meta: [
      { title: "Blog — REWEAR" },
      { name: "description", content: "Tái sử dụng thời trang: bảo vệ môi trường và tối ưu chi phí cùng tủ đồ xoay vòng." },
    ],
  }),
  component: BlogPage,
});

function BlogPage() {
  return (
    <div className="min-h-screen">
      <SiteHeader />

      {/* Hero */}
      <section className="bg-cream px-6 py-24 md:py-32">
        <div className="mx-auto max-w-4xl text-center">
          <span className="tracking-luxe text-sage-foreground">Lối sống bền vững</span>
          <h1 className="mt-4 font-display text-5xl leading-[1.1] md:text-7xl">
            Mặc đẹp hơn. Mua ít đi.{" "}
            <br className="hidden md:block" />
            <span className="italic text-muted-foreground/80">Sống trọn vẹn hơn.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
            Ngành công nghiệp thời trang là một trong những tác nhân gây ô nhiễm lớn nhất thế giới.
            Bằng cách chuyển từ &quot;sở hữu&quot; sang &quot;chia sẻ&quot;, bạn không chỉ nâng tầm
            phong cách mà còn đóng góp vào một tương lai xanh.
          </p>
        </div>
      </section>

      {/* Stats */}
      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="grid gap-12 md:grid-cols-3">
          <Stat
            number="2.700"
            unit="Lít nước"
            desc="Được tiết kiệm mỗi khi bạn tái sử dụng một chiếc áo thun thay vì mua mới — lượng nước một người uống trong 2,5 năm."
          />
          <Stat
            number="-70%"
            unit="Khí thải Carbon"
            desc="Mức giảm lượng khí thải carbon khi kéo dài vòng đời của một món đồ thời trang thêm 9 tháng."
          />
          <Stat
            number="80%"
            unit="Tiết kiệm chi phí"
            desc="So với việc mua một chiếc váy thiết kế giá 2 triệu, bạn chỉ mất chưa tới 400 nghìn để mặc nó rộng rãi nhất."
          />
        </div>
      </section>

      {/* Article 1: Môi trường */}
      <section className="border-t border-border/50 bg-background px-6 py-24">
        <div className="mx-auto grid max-w-6xl gap-16 md:grid-cols-2 md:items-center">
          <div>
            <div className="aspect-[4/5] w-full overflow-hidden bg-cream">
              <img
                src={blogCircularFashion}
                alt="Tủ quần áo vintage — thời trang tuần hoàn bền vững"
                className="h-full w-full object-cover"
                loading="lazy"
              />
            </div>
          </div>
          <div>
            <span className="tracking-luxe text-sage-foreground">Môi trường</span>
            <h2 className="mt-4 font-display text-4xl leading-tight">
              Giải cứu hành tinh từ chính tủ quần áo của bạn.
            </h2>
            <div className="mt-6 space-y-4 text-muted-foreground">
              <p>
                Mỗi năm, hàng triệu tấn quần áo bị vứt bỏ ra các bãi rác, trong khi phần lớn chúng
                vẫn còn có thể sử dụng tốt. Fast fashion khuyến khích vòng lặp mua sắm và vứt bỏ
                chóng vánh, tạo áp lực khổng lồ lên tài nguyên thiên nhiên.
              </p>
              <p>
                Thuê đồ thay vì mua mới chính là giải pháp &quot;Fashion Detox&quot; hoàn hảo. Bằng
                cách sử dụng REWEAR, mỗi món đồ cao cấp được quay vòng tới 10–15 người sử dụng —
                giảm rác thải dệt may và sức ép lên môi trường nước ở các quốc gia sản xuất.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Article 2: Kinh tế cá nhân */}
      <section className="bg-cream px-6 py-24">
        <div className="mx-auto grid max-w-6xl gap-16 md:grid-cols-2 md:items-center">
          <div className="order-2 md:order-1">
            <span className="tracking-luxe text-sage-foreground">Kinh tế cá nhân</span>
            <h2 className="mt-4 font-display text-4xl leading-tight">
              Mặc đủ hiệu mỗi ngày mà không màng &quot;viêm màng túi&quot;.
            </h2>
            <div className="mt-6 space-y-4 text-muted-foreground">
              <p>
                Phụ nữ thường chỉ mặc 20% số quần áo trong tủ trong 80% thời gian. Những món thiết
                kế đắt đỏ thường chỉ được mặc 1–2 lần cho dịp đặc biệt.
              </p>
              <p>
                Với mô hình xoay vòng của REWEAR, bạn giải phóng tài chính cá nhân. Gói{" "}
                <strong>REWEAR Go</strong> chỉ 499.000đ/tháng mang đến 4 lượt thuê linh hoạt — luôn
                có đồ mới mỗi tuần, bắt kịp xu hướng, trong khi ngân sách dành cho trải nghiệm sống
                ý nghĩa hơn.
              </p>
            </div>
          </div>
          <div className="order-1 md:order-2">
            <div className="aspect-[4/5] w-full overflow-hidden bg-background">
              <img
                src={blogSmartSpending}
                alt="Phong cách thời trang nữ — tiết kiệm chi phí khi thuê đồ"
                className="h-full w-full object-cover"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Article 3: Văn hoá & Cộng đồng */}
      <section className="border-t border-border/50 bg-background px-6 py-24">
        <div className="mx-auto grid max-w-6xl gap-16 md:grid-cols-2 md:items-center">
          <div>
            <div className="aspect-[4/5] w-full overflow-hidden bg-cream">
              <img
                src={blogSustainableCommunity}
                alt="Váy midi thời trang — chia sẻ và xoay vòng cùng cộng đồng"
                className="h-full w-full object-cover"
                loading="lazy"
              />
            </div>
          </div>
          <div>
            <span className="tracking-luxe text-sage-foreground">Văn hoá &amp; Cộng đồng</span>
            <h2 className="mt-4 font-display text-4xl leading-tight">
              Thời trang tái sử dụng là thú chơi lâu bền, không phải thị trường đầu tư.
            </h2>
            <div className="mt-6 space-y-4 text-muted-foreground">
              <p>
                Nhiều người lầm tưởng secondhand hay archive là đầu tư sinh lời — mua thấp bán cao,
                giống thị trường sneakers đã qua đỉnh. Tích trữ quần áo không mang tính thanh khoản
                cao và dễ biến tủ đồ thành &quot;kho chứa rủi ro&quot; khi xu hướng qua đi.
              </p>
              <p>
                REWEAR tin rằng thời trang tuần hoàn là <strong>thú chơi lâu bền</strong> dựa trên
                cộng đồng và thẩm mỹ. Thuê đồ thay vì mua đắt, bạn loại bỏ rủi ro ôm hàng lỗi mốt
                — tận hưởng thiết kế độc đáo rồi trả về cộng đồng để tiếp tục vòng đời ý nghĩa.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-3xl px-6 py-32 text-center">
        <span className="tracking-luxe text-sage-foreground">Bắt đầu ngay hôm nay</span>
        <h2 className="mt-4 font-display text-4xl md:text-5xl">
          Hãy để tủ đồ của bạn <br /> &quot;thở&quot; cùng REWEAR.
        </h2>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link
            to="/catalog"
            className="tracking-luxe inline-block rounded-full bg-foreground px-8 py-4 text-background transition hover:bg-foreground/90"
          >
            Khám phá tủ đồ
          </Link>
          <Link
            to="/plans"
            className="tracking-luxe inline-block rounded-full border border-foreground px-8 py-4 text-foreground transition hover:bg-cream"
          >
            Xem gói thuê
          </Link>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

function Stat({ number, unit, desc }: { number: string; unit: string; desc: string }) {
  return (
    <div className="border-t border-foreground/20 pt-6">
      <div className="font-display text-5xl md:text-6xl">{number}</div>
      <div className="tracking-luxe mt-2 text-sage-foreground">{unit}</div>
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{desc}</p>
    </div>
  );
}