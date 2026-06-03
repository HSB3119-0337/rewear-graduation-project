export function SiteFooter() {
  return (
    <footer className="mt-32 border-t border-foreground/10 bg-footer">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-16 md:grid-cols-4">
        <div>
          <div className="font-display text-3xl">REWEAR.</div>
          <p className="mt-4 max-w-xs text-sm text-muted-foreground">
            Tủ đồ xoay vòng dành cho phụ nữ Hà Nội. Mặc đẹp hơn, mua ít đi.
          </p>
        </div>
        <FooterCol title="Khám phá" items={["Tủ đồ", "Local brand", "Bộ sưu tập mùa"]} />
        <FooterCol title="REWEAR" items={["Cách hoạt động", "REWEAR Station", "Vệ sinh & kiểm định"]} />
        <FooterCol title="Hỗ trợ" items={["FAQ", "Chính sách thuê", "Liên hệ"]} />
      </div>
      <div className="border-t border-foreground/10 py-6 text-center text-xs text-muted-foreground">
        © 2026 REWEAR · Hanoi, Vietnam
      </div>
    </footer>
  );
}

function FooterCol({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <div className="tracking-luxe mb-4 text-foreground">{title}</div>
      <ul className="space-y-2 text-sm text-muted-foreground">
        {items.map((i) => (
          <li key={i} className="cursor-pointer hover:text-foreground">{i}</li>
        ))}
      </ul>
    </div>
  );
}
