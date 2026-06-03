import { createFileRoute, redirect } from "@tanstack/react-router";

// Trang dashboard cũ dùng mock data đã bị thay thế bằng /wardrobe (kết nối Supabase).
// Để không phá vỡ link cũ, redirect mọi truy cập sang /wardrobe.
export const Route = createFileRoute("/dashboard")({
  beforeLoad: () => {
    throw redirect({ to: "/wardrobe", replace: true });
  },
});
