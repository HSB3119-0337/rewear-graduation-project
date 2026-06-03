import type { CccdVerification } from "@/lib/cccd/cccdService";

export function CccdStatusBanner({ verification }: { verification: CccdVerification | null }) {
  if (!verification) return null;

  const styles: Record<string, string> = {
    approved: "border-sage-foreground/40 bg-sage text-sage-foreground",
    pending: "border-amber-600/30 bg-amber-50 text-amber-900",
    rejected: "border-destructive/40 bg-destructive/5 text-destructive",
  };

  const labels: Record<string, string> = {
    approved: "CCCD đã xác minh",
    pending: "CCCD đang chờ xác minh",
    rejected: "CCCD bị từ chối — vui lòng gửi lại",
  };

  const status = verification.verificationStatus;

  return (
    <div className={`rounded-md border px-4 py-3 text-sm ${styles[status] ?? styles.pending}`}>
      <p className="tracking-luxe text-xs font-medium">{labels[status]}</p>
      <p className="mt-1">
        {verification.fullName} · {verification.cccdMasked}
      </p>
    </div>
  );
}
