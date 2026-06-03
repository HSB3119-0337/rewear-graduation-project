import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const Route = createFileRoute("/find-outfit")({
  head: () => ({
    meta: [
      { title: "Tìm outfit phù hợp — REWEAR" },
      { name: "description", content: "Chọn nhanh nhóm phong cách để khám phá outfit phù hợp với bạn." },
    ],
  }),
  component: FindOutfit,
});

const styleGroups = [
  {
    key: "PRO_OFFICE",
    label: "Professional Chic",
    desc: "Thanh lịch, quyền lực cho môi trường công sở",
    chip: "PRO-OFFICE",
    chipClass: "text-sage-foreground",
  },
  {
    key: "PRO_EVENT",
    label: "Modern Feminine",
    desc: "Nữ tính, sang trọng cho các dịp đặc biệt",
    chip: "PRO-EVENT",
    chipClass: "text-rose-600",
  },
  {
    key: "GO_TRENDY",
    label: "Gen Z Trendsetter",
    desc: "Bắt trend TikTok/Pinterest, năng động",
    chip: "GO-TRENDY",
    chipClass: "text-blue-500",
  },
  {
    key: "LOCAL_VIBE",
    label: "Hanoi Heritage",
    desc: "Cổ điển, hoài niệm, phù hợp phố cổ",
    chip: "LOCAL-VIBE",
    chipClass: "text-amber-600",
  },
] as const;

function FindOutfit() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <span className="tracking-luxe text-sage-foreground">Tìm outfit</span>
          <h1 className="mt-2 font-display text-5xl md:text-6xl">Bạn muốn mặc theo vibe nào?</h1>
          <p className="mt-6 text-muted-foreground">
            Chọn nhanh nhóm phong cách. Hệ thống sẽ đưa bạn tới tủ đồ đã lọc sẵn.
          </p>
        </div>

        <div className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          {styleGroups.map((g) => (
            <Link
              key={g.key}
              to="/catalog"
              search={{ style: g.key }}
              className="p-8 border border-border rounded-2xl hover:border-foreground hover:bg-foreground/5 transition group"
            >
              <div className={`font-display text-2xl ${g.chipClass}`}>{g.chip}</div>
              <h2 className="mt-4 font-display text-2xl group-hover:underline">{g.label}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{g.desc}</p>
            </Link>
          ))}
        </div>

        <div className="mt-14 flex flex-wrap items-center justify-center gap-4">
          <Link
            to="/plans"
            className="tracking-luxe rounded-full bg-foreground px-7 py-3.5 text-background transition hover:bg-foreground/85"
          >
            Chọn gói thuê
          </Link>
          <Link
            to="/hygiene"
            className="tracking-luxe rounded-full border border-foreground px-7 py-3.5 transition hover:bg-foreground hover:text-background"
          >
            Quy trình vệ sinh
          </Link>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}

