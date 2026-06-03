import { useState } from "react";
import {
  canProceedWithCccd,
  fetchLatestCccdVerification,
  maskCccdNumber,
  submitCccdVerification,
  type CccdVerification,
} from "@/lib/cccd/cccdService";
import { CheckoutField, CheckoutFileField } from "./CheckoutField";
import { CccdStatusBanner } from "./CccdStatusBanner";

type Props = {
  userId: string;
  initialVerification?: CccdVerification | null;
  onVerified: (verification: CccdVerification) => void;
  onBack: () => void;
};

export function CCCDVerificationStep({
  userId,
  initialVerification,
  onVerified,
  onBack,
}: Props) {
  const [verification, setVerification] = useState<CccdVerification | null>(
    initialVerification ?? null,
  );
  const [fullName, setFullName] = useState("");
  const [cccdNumber, setCccdNumber] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [frontFile, setFrontFile] = useState<File | null>(null);
  const [backFile, setBackFile] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const gate = canProceedWithCccd(verification);

  const handleSkipWithExisting = () => {
    if (verification && gate.canProceed) onVerified(verification);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const result = await submitCccdVerification(userId, {
      fullName,
      cccdNumber,
      dateOfBirth,
      phoneNumber,
      frontFile: frontFile!,
      backFile: backFile!,
      consent,
    });

    setSubmitting(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setVerification(result.verification);
    onVerified(result.verification);
  };

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Xác minh CCCD bắt buộc trước thanh toán. Ảnh được lưu riêng tư, không công khai.
      </p>

      {verification && <CccdStatusBanner verification={verification} />}

      {gate.canProceed && verification ? (
        <div className="flex flex-wrap gap-3 border-t border-border pt-6">
          <button
            type="button"
            onClick={onBack}
            className="tracking-luxe rounded-full border border-border px-5 py-2.5 text-sm hover:border-foreground"
          >
            ← Quay lại
          </button>
          <button
            type="button"
            onClick={handleSkipWithExisting}
            className="tracking-luxe rounded-full bg-foreground px-6 py-2.5 text-sm text-background hover:bg-foreground/85"
          >
            Tiếp tục thanh toán →
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <CheckoutField label="Họ và tên" value={fullName} onChange={setFullName} required />
            <CheckoutField
              label="Số CCCD"
              value={cccdNumber}
              onChange={setCccdNumber}
              required
              placeholder="12 chữ số"
            />
            <CheckoutField
              label="Ngày sinh"
              type="date"
              value={dateOfBirth}
              onChange={setDateOfBirth}
              required
            />
            <CheckoutField
              label="Số điện thoại"
              type="tel"
              value={phoneNumber}
              onChange={setPhoneNumber}
              required
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <CheckoutFileField label="Ảnh mặt trước CCCD" file={frontFile} onChange={setFrontFile} />
            <CheckoutFileField label="Ảnh mặt sau CCCD" file={backFile} onChange={setBackFile} />
          </div>

          {cccdNumber.replace(/\D/g, "").length >= 4 && (
            <p className="text-xs text-muted-foreground">
              Hiển thị: {maskCccdNumber(cccdNumber)}
            </p>
          )}

          <label className="flex gap-3 text-sm leading-relaxed">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-1"
            />
            <span>
              Tôi xác nhận thông tin CCCD là chính xác và đồng ý sử dụng thông tin này cho mục đích
              xác minh thuê đồ.
            </span>
          </label>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <div className="flex flex-wrap gap-3 border-t border-border pt-6">
            <button
              type="button"
              onClick={onBack}
              className="tracking-luxe rounded-full border border-border px-5 py-2.5 text-sm hover:border-foreground"
            >
              ← Quay lại
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="tracking-luxe rounded-full bg-foreground px-6 py-2.5 text-sm text-background hover:bg-foreground/85 disabled:opacity-40"
            >
              {submitting ? "Đang gửi…" : "Gửi xác minh & tiếp tục"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export async function loadCccdForUser(userId: string) {
  return fetchLatestCccdVerification(userId);
}
