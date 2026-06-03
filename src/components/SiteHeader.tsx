import { Link, useNavigate } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useState, useEffect } from "react";
import { HeaderCartButton } from "@/components/cart/HeaderCartButton";
import { useAuth } from "@/lib/authContext";

const nav = [
  { to: "/catalog", label: "Tủ đồ" },
  { to: "/recommendations", label: "Gợi ý", title: "Gợi ý thuê đồ — Recommendation" },
  { to: "/how-it-works", label: "Cách hoạt động" },
  { to: "/plans", label: "Gói thuê" },
  { to: "/wardrobe", label: "Tủ đồ cá nhân", title: "My Wardrobe" },
  { to: "/blog", label: "Blog" },
] as const;

export function SiteHeader() {
  const [isOpen, setIsOpen] = useState(false);
  const { user, profile, loading, signOut } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) setIsOpen(false);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handleSignOut = async () => {
    setIsOpen(false);
    await signOut();
    navigate({ to: "/login", replace: true });
  };

  const displayName =
    profile?.full_name ||
    (user?.email ? user.email.split("@")[0] : "Tài khoản");

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-header-foreground/15 bg-header text-header-foreground">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <Link to="/" className="font-display text-2xl tracking-tight text-header-foreground">
            REWEAR<span className="text-footer">.</span>
          </Link>
          <nav className="hidden gap-9 md:flex">
            {nav.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                title={"title" in n ? n.title : undefined}
                className="tracking-luxe text-header-foreground/70 transition hover:text-header-foreground"
                activeProps={{ className: "tracking-luxe text-header-foreground" }}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="hidden items-center gap-4 md:flex">
            {loading ? (
              <span className="tracking-luxe text-xs text-header-foreground/50">…</span>
            ) : user ? (
              <>
                <Link
                  to="/wardrobe"
                  className="tracking-luxe text-header-foreground/80 transition hover:text-header-foreground"
                  title={displayName}
                >
                  {displayName}
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="tracking-luxe rounded-full border border-header-foreground px-5 py-2 transition hover:bg-header-foreground hover:text-header"
                >
                  Đăng xuất
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="tracking-luxe text-header-foreground/80 transition hover:text-header-foreground"
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/signup"
                  className="tracking-luxe rounded-full border border-header-foreground px-5 py-2 transition hover:bg-header-foreground hover:text-header"
                >
                  Đăng ký
                </Link>
              </>
            )}
          </div>
          <div className="flex items-center gap-1 text-header-foreground md:hidden">
            <HeaderCartButton onOpen={() => setIsOpen(false)} />
            <button
              type="button"
              className="flex size-10 items-center justify-center rounded-full transition hover:bg-header-foreground/10"
              onClick={() => setIsOpen(!isOpen)}
              aria-label={isOpen ? "Đóng menu" : "Mở menu"}
            >
              {isOpen ? <X className="size-6" /> : <Menu className="size-6" />}
            </button>
          </div>
        </div>
      </header>

      {isOpen && (
        <div className="fixed inset-x-0 top-16 bottom-0 z-50 flex flex-col border-t border-header-foreground/15 bg-header p-6 text-header-foreground md:hidden">
          <nav className="flex flex-col gap-6 text-xl">
            {nav.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                title={"title" in n ? n.title : undefined}
                onClick={() => setIsOpen(false)}
                className="font-display transition hover:text-footer"
                activeProps={{ className: "text-footer" }}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="mt-10 flex flex-col gap-3">
            {loading ? null : user ? (
              <>
                <Link
                  to="/wardrobe"
                  onClick={() => setIsOpen(false)}
                  className="tracking-luxe block w-full rounded-full border border-header-foreground py-3 text-center"
                >
                  {displayName}
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="tracking-luxe block w-full rounded-full bg-header-foreground py-3 text-center text-header"
                >
                  Đăng xuất
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setIsOpen(false)}
                  className="tracking-luxe block w-full rounded-full border border-header-foreground py-3 text-center"
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setIsOpen(false)}
                  className="tracking-luxe block w-full rounded-full bg-header-foreground py-3 text-center text-header"
                >
                  Đăng ký
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
