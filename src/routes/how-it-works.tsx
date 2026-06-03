import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { stations } from "@/lib/data";

export const Route = createFileRoute("/how-it-works")({
  head: () => ({
    meta: [
      { title: "Cách hoạt động — REWEAR" },
      { name: "description", content: "3 bước thuê đồ tại REWEAR: chọn — nhận — đổi/trả. Mạng lưới REWEAR Station tại Hà Nội." },
    ],
  }),
  component: HowItWorks,
});

function HowItWorks() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <section className="mx-auto max-w-7xl px-6 py-20">
        <span className="tracking-luxe text-sage-foreground">Quy trình</span>
        <h1 className="mt-3 max-w-3xl font-display text-5xl md:text-6xl">
          Ba bước. Một tủ đồ không bao giờ cũ.
        </h1>

        <div className="mt-20 space-y-24">
          <Step n="01" t="Chọn đồ"
            d="Duyệt tủ đồ và lọc theo dịp (đi làm, cafe, tiệc cưới, chụp kỷ yếu), thời tiết Hà Nội (mùa hè linen, mùa đông áo dạ, mùa nồm vải nhanh khô), local brand và size." />
          <Step n="02" t="Nhận & mặc"
            d="Chọn nhận đồ tận nhà hoặc ghé một REWEAR Station — chuỗi quán cafe đối tác — để lấy đồ và miễn phí giao hàng." />
          <Step n="03" t="Đổi đồ / trả đồ"
            d="Mặc xong gửi trả qua shipper. Nếu bạn dùng gói thuê bao Pro hoặc Go, chỉ cần đặt món mới — shipper sẽ giao món mới và thu hồi món cũ trong cùng một lần." />
        </div>
      </section>

      <section className="bg-cream">
        <div className="mx-auto max-w-7xl px-6 py-20">
          <div className="mb-12 max-w-2xl">
            <span className="tracking-luxe text-sage-foreground">REWEAR Station</span>
            <h2 className="mt-2 font-display text-4xl">Nhận đồ ngay tại quán cafe yêu thích.</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {stations.map((s) => (
              <div key={s.id} className="flex items-start justify-between border border-border bg-background p-6">
                <div>
                  <div className="tracking-luxe text-sage-foreground">{s.district}</div>
                  <div className="mt-2 font-display text-xl">{s.name}</div>
                  <div className="mt-1 text-sm text-muted-foreground">{s.address}</div>
                </div>
                <span className="tracking-luxe rounded-full border border-foreground px-3 py-1 text-[10px]">Mở</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-6 py-24 text-center">
        <h2 className="font-display text-4xl">Sẵn sàng thay tủ đồ?</h2>
        <Link to="/catalog" className="tracking-luxe mt-8 inline-block rounded-full bg-foreground px-8 py-4 text-background">
          Khám phá tủ đồ
        </Link>
      </section>
      <SiteFooter />
    </div>
  );
}

function Step({ n, t, d }: { n: string; t: string; d: string }) {
  return (
    <div className="grid gap-6 border-t border-foreground/30 pt-8 md:grid-cols-[180px_1fr]">
      <div className="font-display text-6xl text-sage-foreground">{n}</div>
      <div>
        <h3 className="font-display text-3xl">{t}</h3>
        <p className="mt-3 max-w-2xl text-muted-foreground">{d}</p>
      </div>
    </div>
  );
}
