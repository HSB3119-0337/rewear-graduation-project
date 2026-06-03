import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { MyWardrobe } from "@/components/MyWardrobe";
import { AuthGuard } from "@/components/AuthGuard";

export const Route = createFileRoute("/wardrobe")({
  head: () => ({ meta: [{ title: "Tủ đồ cá nhân — REWEAR" }] }),
  component: WardrobePage,
});

function WardrobePage() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <AuthGuard>
        <MyWardrobe />
      </AuthGuard>
      <SiteFooter />
    </div>
  );
}
