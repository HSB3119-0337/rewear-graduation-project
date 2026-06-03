import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";

export type CccdVerificationStatus = "pending" | "approved" | "rejected";

export type CccdVerification = {
  id: string;
  fullName: string;
  cccdMasked: string;
  dateOfBirth: string;
  phoneNumber: string;
  verificationStatus: CccdVerificationStatus;
  createdAt: string;
};

export type CccdSubmitInput = {
  fullName: string;
  cccdNumber: string;
  dateOfBirth: string;
  phoneNumber: string;
  frontFile: File;
  backFile: File;
  consent: boolean;
};

const CCCD_BUCKET = "cccd";

export function maskCccdNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 4) return "********";
  return `${"*".repeat(Math.max(8, digits.length - 4))}${digits.slice(-4)}`;
}

export function validateCccdForm(input: Omit<CccdSubmitInput, "frontFile" | "backFile"> & {
  frontFile?: File | null;
  backFile?: File | null;
}): string | null {
  if (!input.fullName.trim()) return "Vui lòng nhập họ tên.";
  if (!input.phoneNumber.trim()) return "Vui lòng nhập số điện thoại.";
  if (!input.dateOfBirth) return "Vui lòng chọn ngày sinh.";
  const digits = input.cccdNumber.replace(/\D/g, "");
  if (digits.length < 9 || digits.length > 12) return "Số CCCD cần từ 9–12 chữ số.";
  if (!input.frontFile) return "Vui lòng tải ảnh mặt trước CCCD.";
  if (!input.backFile) return "Vui lòng tải ảnh mặt sau CCCD.";
  if (!input.consent) return "Bạn cần xác nhận cam kết thông tin CCCD.";
  return null;
}

function mapRow(row: {
  id: string;
  full_name: string;
  cccd_last4: string;
  date_of_birth: string;
  phone_number: string;
  verification_status: CccdVerificationStatus;
  created_at: string;
}): CccdVerification {
  return {
    id: row.id,
    fullName: row.full_name,
    cccdMasked: maskCccdNumber(row.cccd_last4),
    dateOfBirth: row.date_of_birth,
    phoneNumber: row.phone_number,
    verificationStatus: row.verification_status,
    createdAt: row.created_at,
  };
}

/** Lấy xác minh CCCD mới nhất của user. */
export async function fetchLatestCccdVerification(
  userId: string,
): Promise<CccdVerification | null> {
  if (!isSupabaseConfigured) return null;

  const { data, error } = await supabase
    .from("cccd_verifications")
    .select("id, full_name, cccd_last4, date_of_birth, phone_number, verification_status, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !data) return null;
  return mapRow(data as Parameters<typeof mapRow>[0]);
}

async function uploadCccdImage(userId: string, verificationId: string, side: "front" | "back", file: File) {
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${userId}/${verificationId}/${side}.${ext}`;
  const { error } = await supabase.storage.from(CCCD_BUCKET).upload(path, file, {
    upsert: true,
    contentType: file.type || "image/jpeg",
  });
  if (error) throw new Error(error.message);
  return path;
}

/**
 * Gửi xác minh CCCD — upload ảnh private, chỉ lưu path + 4 số cuối.
 * MVP: sau khi upload thành công đặt status = pending (admin duyệt sau).
 */
export async function submitCccdVerification(
  userId: string,
  input: CccdSubmitInput,
): Promise<{ ok: true; verification: CccdVerification } | { ok: false; error: string }> {
  if (!isSupabaseConfigured) {
    return { ok: false, error: "Supabase chưa được cấu hình." };
  }

  const validation = validateCccdForm(input);
  if (validation) return { ok: false, error: validation };

  const digits = input.cccdNumber.replace(/\D/g, "");
  const last4 = digits.slice(-4);
  const verificationId = crypto.randomUUID();

  try {
    const frontPath = await uploadCccdImage(userId, verificationId, "front", input.frontFile);
    const backPath = await uploadCccdImage(userId, verificationId, "back", input.backFile);

    const { data, error } = await supabase
      .from("cccd_verifications")
      .insert({
        id: verificationId,
        user_id: userId,
        full_name: input.fullName.trim(),
        cccd_last4: last4,
        date_of_birth: input.dateOfBirth,
        phone_number: input.phoneNumber.trim(),
        cccd_front_path: frontPath,
        cccd_back_path: backPath,
        verification_status: "pending",
      })
      .select("id, full_name, cccd_last4, date_of_birth, phone_number, verification_status, created_at")
      .single();

    if (error) return { ok: false, error: error.message };

    await supabase
      .from("profiles")
      .update({ kyc_status: "pending" })
      .eq("id", userId);

    return { ok: true, verification: mapRow(data as Parameters<typeof mapRow>[0]) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Không tải được ảnh CCCD." };
  }
}

/** Signed URL để xem ảnh CCCD của chính user (không public). */
export async function getCccdSignedUrl(path: string, expiresIn = 300): Promise<string | null> {
  if (!isSupabaseConfigured || !path) return null;
  const { data, error } = await supabase.storage.from(CCCD_BUCKET).createSignedUrl(path, expiresIn);
  if (error) return null;
  return data.signedUrl;
}

export function canProceedWithCccd(verification: CccdVerification | null): {
  canProceed: boolean;
  needsForm: boolean;
  message: string | null;
} {
  if (!verification) {
    return { canProceed: false, needsForm: true, message: null };
  }
  if (verification.verificationStatus === "approved") {
    return { canProceed: true, needsForm: false, message: "CCCD đã xác minh" };
  }
  if (verification.verificationStatus === "pending") {
    return {
      canProceed: true,
      needsForm: false,
      message: "CCCD đang chờ xác minh — bạn vẫn có thể tiếp tục thanh toán.",
    };
  }
  return {
    canProceed: false,
    needsForm: true,
    message: "CCCD bị từ chối — vui lòng gửi lại.",
  };
}
