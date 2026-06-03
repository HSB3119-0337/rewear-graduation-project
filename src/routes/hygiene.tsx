import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { CheckCircle2 } from "lucide-react";

export const Route = createFileRoute("/hygiene")({
  head: () => ({
    meta: [
      { title: "Quy trình vệ sinh — REWEAR" },
      { name: "description", content: "Tìm hiểu quy trình vệ sinh sinh học của REWEAR, đảm bảo mọi món đồ đều sạch sẽ như mới." },
    ],
  }),
  component: HygienePage,
});

function HygienePage() {
  const steps = [
    {
      n: "01",
      t: "Thu hồi & Kiểm định ban đầu",
      d: "Nhân viên kiểm tra tổng quát tình trạng đồ, đánh dấu các vết bẩn cần xử lý đặc biệt.",
    },
    {
      n: "02",
      t: "Xử lý vết bẩn",
      d: "Sử dụng dung dịch sinh học để xử lý các vết bẩn cứng đầu, đảm bảo không làm hỏng vải.",
    },
    {
      n: "03",
      t: "Giặt sinh học",
      d: "Giặt bằng công nghệ Bio-cleaning, giữ nguyên vải và màu sắc, diệt 99.9% vi khuẩn.",
    },
    {
      n: "04",
      t: "Hấp sấy & Phơi khô",
      d: "Hấp sấy bằng nhiệt độ chuẩn, phơi khô trong môi trường khử trùng.",
    },
    {
      n: "05",
      t: "Kiểm tra cuối",
      d: "Kiểm định chất lượng vải, màu sắc, dán tem vệ sinh và đóng gói.",
    },
    {
      n: "06",
      t: "Nhập kho & Sẵn sàng thuê",
      d: "Đồ được vào kho, sẵn sàng đến tay bạn.",
    },
  ];

  const features = [
    {
      title: "Công nghệ Bio-cleaning",
      desc: "Sử dụng dung dịch sinh học, không chứa clo, an toàn cho da và vải.",
    },
    {
      title: "Tem vệ sinh rõ ràng",
      desc: "Mọi món đồ đều có tem ghi rõ ngày kiểm định vệ sinh.",
    },
    {
      title: "Khử trùng 99.9% vi khuẩn",
      desc: "Đảm bảo an toàn tuyệt đối cho người dùng.",
    },
  ];

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <section className="mx-auto max-w-7xl px-6 pt-20 pb-12">
        <div className="mx-auto max-w-3xl text-center">
          <span className="tracking-luxe text-sage-foreground">Quy trình</span>
          <h1 className="mt-3 font-display text-5xl md:text-6xl">
            Vệ sinh sinh học
          </h1>
          <p className="mt-5 text-muted-foreground">
            Chúng tôi hiểu nỗi lo của bạn. Mọi món đồ tại REWEAR đều trải qua quy trình vệ sinh nghiêm ngặt 6 bước, sạch sẽ như mới.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-20">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {steps.map((step) => (
            <div key={step.n} className="border-t border-foreground/30 pt-6">
              <div className="font-display text-5xl text-sage-foreground">{step.n}</div>
              <h3 className="mt-6 font-display text-2xl">{step.t}</h3>
              <p className="mt-3 text-sm text-muted-foreground">{step.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-cream py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-14 max-w-2xl">
            <span className="tracking-luxe text-sage-foreground">Đặc điểm</span>
            <h2 className="mt-2 font-display text-4xl md:text-5xl">
              Vì sao bạn có thể yên tâm?
            </h2>
          </div>
          <div className="grid gap-10 md:grid-cols-3">
            {features.map((f) => (
              <div key={f.title}>
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-8 h-8 text-sage-foreground" />
                  <h3 className="font-display text-2xl">{f.title}</h3>
                </div>
                <p className="mt-4 text-sm text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
