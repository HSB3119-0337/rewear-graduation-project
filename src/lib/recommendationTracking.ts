import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";

export type InteractionType = "view" | "wishlist" | "rent" | "click";

/**
 * Ghi nhận tương tác sản phẩm (Supabase) — dùng cho rule-based scoring sau này.
 * Không chặn UI nếu lỗi hoặc chưa cấu hình Supabase.
 */
export async function trackProductInteraction(
  userId: string,
  productId: string,
  interactionType: InteractionType,
) {
  if (!isSupabaseConfigured() || !userId || !productId) return;

  try {
    await supabase.from("product_interactions").insert({
      user_id: userId,
      product_id: productId,
      interaction_type: interactionType,
    });
  } catch {
    // MVP: silent fail — không làm gián đoạn trải nghiệm thuê
  }
}
