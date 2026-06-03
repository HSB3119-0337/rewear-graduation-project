import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PUBLIC_PLANS, useWardrobe, type Plan } from "@/lib/wardrobeStore";
import { useAuth } from "@/lib/authContext";
import { formatVnd } from "@/lib/data";

export const Route = createFileRoute("/plans")({
  head: () => ({
    meta: [
      { title: "Gói thuê — REWEAR" },
      { name: "description", content: "Chọn gói thuê tháng: REWEAR Go hoặc REWEAR Pro. Linh hoạt cho mọi nhịp sống." },
    ],
  }),
  component: Plans,
});

function Plans() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const wardrobe = useWardrobe();
  const { user, loading: authLoading } = useAuth();

  // Child route: /plans/checkout/$planId (requires Outlet)
  if (pathname.startsWith("/plans/checkout/")) {
    return <Outlet />;
  }

  const handleChoose = (plan: Plan) => {
    if (authLoading) return;
    const checkoutRedirect = `/plans/checkout/${plan.id}`;
    if (!user) {
      navigate({ to: "/login", search: { redirect: checkoutRedirect } });
      return;
    }
    navigate({ to: "/plans/checkout/$planId", params: { planId: plan.id } });
  };

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <span className="tracking-luxe text-sage-foreground">Gói thuê</span>
          <h1 className="mt-3 font-display text-5xl md:text-6xl">Chọn nhịp sống của bạn.</h1>
          <p className="mt-5 text-muted-foreground">
            Hai gói thuê bao tháng. Huỷ bất cứ lúc nào. Không giới hạn local brand.
          </p>
          {!authLoading && !user && (
            <p className="mt-3 tracking-luxe text-xs text-muted-foreground">
              Đăng nhập để chọn gói.{" "}
              <Link to="/login" search={{ redirect: "/plans" }} className="border-b border-foreground/40 text-foreground">
                Đăng nhập →
              </Link>
            </p>
          )}
          {wardrobe.subscription && (
            <p className="mt-3 tracking-luxe text-xs text-sage-foreground">
              Gói hiện tại: {wardrobe.subscription.planName}
            </p>
          )}
        </div>

        {/* Plan cards — 2 columns */}
        <div className="mx-auto mt-14 grid max-w-3xl gap-6 md:grid-cols-2">
          {PUBLIC_PLANS.map((plan) => {
            const active = wardrobe.subscription?.planId === plan.id;
            const hasSub = Boolean(wardrobe.subscription);
            const cta = !hasSub ? "Mua gói" : active ? "Gia hạn gói" : "Nâng cấp gói";
            return (
              <PlanCard
                key={plan.id}
                plan={plan}
                active={active}
                featured={plan.id === "premium"}
                ctaLabel={cta}
                onChoose={() => handleChoose(plan)}
                chooseDisabled={authLoading}
              />
            );
          })}
        </div>

        {/* Comparison table — 2 plans */}
        <div className="mx-auto mt-20 max-w-3xl">
          <h2 className="mb-6 font-display text-3xl">So sánh chi tiết</h2>
          <div className="overflow-hidden border border-border">
            <table className="w-full text-sm">
              <thead className="bg-cream">
                <tr>
                  <th className="tracking-luxe p-4 text-left">Tiêu chí</th>
                  {PUBLIC_PLANS.map((p) => (
                    <th key={p.id} className="tracking-luxe p-4 text-left">
                      {p.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-border">
                  <td className="p-4 text-muted-foreground">Giá / tháng</td>
                  {PUBLIC_PLANS.map((p) => (
                    <td key={p.id} className="p-4 font-medium">
                      {formatVnd(p.priceVnd)}
                    </td>
                  ))}
                </tr>
                <tr className="border-t border-border">
                  <td className="p-4 text-muted-foreground">Lượt thuê / tháng</td>
                  {PUBLIC_PLANS.map((p) => (
                    <td key={p.id} className="p-4">
                      {p.monthlyRentalLimit}
                    </td>
                  ))}
                </tr>
                <tr className="border-t border-border">
                  <td className="p-4 text-muted-foreground">Slot tối đa</td>
                  {PUBLIC_PLANS.map((p) => (
                    <td key={p.id} className="p-4">
                      {p.maxActiveItems}
                    </td>
                  ))}
                </tr>
                <tr className="border-t border-border">
                  <td className="p-4 text-muted-foreground">Phù hợp</td>
                  {PUBLIC_PLANS.map((p) => (
                    <td key={p.id} className="p-4">
                      {p.audience}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="mx-auto mt-12 max-w-2xl text-center text-xs text-muted-foreground">
          Sau khi chọn gói, vào{" "}
          <Link to="/wardrobe" className="border-b border-foreground/40 text-foreground">
            Tủ đồ cá nhân
          </Link>{" "}
          để xem hạn mức và lượt thuê còn lại.
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}

function PlanCard({
  plan,
  active,
  featured,
  ctaLabel,
  onChoose,
  chooseDisabled,
}: {
  plan: Plan;
  active: boolean;
  featured?: boolean;
  ctaLabel: string;
  onChoose: () => void;
  chooseDisabled?: boolean;
}) {
  return (
    <div
      className={`flex flex-col p-8 ${
        featured ? "bg-foreground text-background" : "border border-border bg-background"
      }`}
    >
      <div className="flex items-start justify-between">
        <span
          className={`tracking-luxe text-xs ${
            featured ? "text-background/70" : "text-sage-foreground"
          }`}
        >
          {plan.audience}
        </span>
        {active && (
          <span
            className={`tracking-luxe rounded-full px-2.5 py-1 text-[10px] ${
              featured ? "bg-background text-foreground" : "bg-sage text-sage-foreground"
            }`}
          >
            Đang dùng
          </span>
        )}
      </div>
      <div className="mt-3 font-display text-4xl">{plan.name}</div>
      <div className="mt-4 flex items-baseline gap-1">
        <span className="font-display text-3xl">{formatVnd(plan.priceVnd)}</span>
        <span className={featured ? "text-background/70" : "text-muted-foreground"}>/ tháng</span>
      </div>
      <ul
        className={`mt-6 space-y-2 text-sm ${
          featured ? "text-background/90" : "text-muted-foreground"
        }`}
      >
        <li>· {plan.monthlyRentalLimit} lượt thuê / tháng</li>
        <li>· Tối đa {plan.maxActiveItems} sản phẩm đang giữ cùng lúc</li>
        <li>· {plan.shortDesc}</li>
      </ul>
      <button
        type="button"
        onClick={onChoose}
        disabled={chooseDisabled}
        className={`tracking-luxe mt-10 rounded-full py-3 text-sm transition disabled:cursor-not-allowed disabled:opacity-50 ${
          featured
            ? "bg-background text-foreground hover:bg-background/90"
            : "bg-foreground text-background hover:bg-foreground/85"
        }`}
      >
        {ctaLabel}
      </button>
    </div>
  );
}
