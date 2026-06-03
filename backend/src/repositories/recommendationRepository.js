import { prisma } from "../config/database.js";
import { getSupabaseAdmin, isSupabaseConfigured } from "../config/supabaseClient.js";
import { parseSizes } from "../services/recommendationScoring.js";

const ACTIVE_ORDER_STATUSES = ["CONFIRMED", "RENTED", "RETURN_REQUESTED"];
const ACTIVE_RENTAL_STATUSES = ["In Use", "Returning Soon", "Overdue"];

function toDateOnly(d) {
  if (!d) return null;
  const x = d instanceof Date ? d : new Date(d);
  if (Number.isNaN(x.getTime())) return null;
  return x.toISOString().slice(0, 10);
}

function datesOverlapRange(selectedDate, startDate, endDate) {
  const sel = new Date(selectedDate);
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(sel.getTime()) || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return false;
  }
  return sel >= start && sel <= end;
}

export async function fetchAvailableProducts() {
  return prisma.product.findMany({
    where: { status: "AVAILABLE" },
    include: { tags: true },
    orderBy: { id: "asc" },
  });
}

export async function fetchProductById(productId) {
  return prisma.product.findUnique({
    where: { id: productId },
    include: { tags: true },
  });
}

/** Product IDs reserved on a given date (Prisma orders + Supabase rentals). */
export async function fetchReservedProductIdsForDate(selectedDate) {
  const reserved = new Set();

  const orders = await prisma.order.findMany({
    where: {
      status: { in: ACTIVE_ORDER_STATUSES },
      startDate: { lte: new Date(`${selectedDate}T23:59:59.999Z`) },
      expectedReturnDate: { gte: new Date(`${selectedDate}T00:00:00.000Z`) },
    },
    select: { productId: true },
  });
  for (const o of orders) reserved.add(String(o.productId));

  if (!isSupabaseConfigured()) return reserved;

  const supabase = getSupabaseAdmin();
  const { data: rentals } = await supabase
    .from("rentals")
    .select("product_id, start_date, return_date, event_date, status")
    .in("status", ACTIVE_RENTAL_STATUSES);

  for (const r of rentals ?? []) {
    if (!r.product_id) continue;
    const start = r.start_date;
    const end = r.return_date;
    const event = r.event_date;
    if (event && event === selectedDate) {
      reserved.add(String(r.product_id));
      continue;
    }
    if (start && end && datesOverlapRange(selectedDate, start, end)) {
      reserved.add(String(r.product_id));
    }
  }

  return reserved;
}

export async function isProductAvailableOnDate(productId, selectedDate) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || product.status !== "AVAILABLE") return false;

  const reserved = await fetchReservedProductIdsForDate(selectedDate);
  return !reserved.has(String(productId));
}

async function fetchSupabaseUserSignals(userId) {
  const empty = {
    interactions: [],
    preferences: null,
    wishlistProductIds: [],
    rentalProductIds: [],
    rentalSizes: [],
    rentalCategories: [],
  };

  if (!userId || !isSupabaseConfigured()) return empty;

  const supabase = getSupabaseAdmin();

  const [interactionsRes, prefsRes, wishlistRes, rentalsRes] = await Promise.all([
    supabase
      .from("product_interactions")
      .select("product_id, interaction_type, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(200),
    supabase.from("user_preferences").select("*").eq("user_id", userId).maybeSingle(),
    supabase.from("wishlist").select("product_id").eq("user_id", userId),
    supabase
      .from("rentals")
      .select("product_id, size, product_name")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const interactions = interactionsRes.data ?? [];
  const preferences = prefsRes.data ?? null;
  const wishlistProductIds = (wishlistRes.data ?? [])
    .map((w) => w.product_id)
    .filter(Boolean)
    .map(String);
  const rentalProductIds = (rentalsRes.data ?? [])
    .map((r) => r.product_id)
    .filter(Boolean)
    .map(String);
  const rentalSizes = (rentalsRes.data ?? []).map((r) => r.size).filter(Boolean);

  return {
    interactions,
    preferences,
    wishlistProductIds,
    rentalProductIds,
    rentalSizes,
    rentalCategories: [],
  };
}

/**
 * Build preference signals from Supabase + Prisma product metadata.
 */
export async function buildUserPreferenceProfile(userId) {
  const signals = await fetchSupabaseUserSignals(userId);
  const viewedProductIds = signals.interactions
    .filter((i) => i.interaction_type === "view" || i.interaction_type === "click")
    .map((i) => String(i.product_id));

  const allHistoryIds = [
    ...new Set([
      ...signals.rentalProductIds,
      ...signals.wishlistProductIds,
      ...viewedProductIds,
    ]),
  ];

  const historyProducts = allHistoryIds.length
    ? await prisma.product.findMany({
        where: { id: { in: allHistoryIds.map((id) => Number(id)).filter((n) => Number.isFinite(n)) } },
        include: { tags: true },
      })
    : [];

  const historyCategories = historyProducts.map((p) => p.category);
  const historyOccasions = historyProducts.flatMap((p) =>
    (p.tags ?? []).filter((t) => t.tagType === "OCCASION").map((t) => t.tagValue),
  );
  const historyColors = historyProducts.flatMap((p) => {
    const text = `${p.name} ${p.material}`.toLowerCase();
    const colors = [];
    if (/đen|black/.test(text)) colors.push("black");
    if (/trắng|white|cream/.test(text)) colors.push("white");
    if (/đỏ|red|burgundy/.test(text)) colors.push("red");
    if (/hồng|pink|rose/.test(text)) colors.push("pink");
    if (/xanh|blue|navy/.test(text)) colors.push("blue");
    if (/beige|camel|nude/.test(text)) colors.push("beige");
    return colors;
  });

  const prefs = signals.preferences;
  const preferredCategories = prefs?.preferred_categories ?? [];
  const preferredColors = prefs?.preferred_colors ?? [];
  const preferredSizes = [
    ...(prefs?.preferred_sizes ?? []),
    ...signals.rentalSizes.map((s) => String(s).toUpperCase()),
  ];
  const preferredOccasions = prefs?.preferred_occasions ?? [];

  const hasEnoughData =
    historyProducts.length > 0 ||
    preferredCategories.length > 0 ||
    preferredSizes.length > 0 ||
    signals.wishlistProductIds.length > 0;

  return {
    preferredCategories: [...new Set([...preferredCategories, ...historyCategories])],
    preferredColors: [...new Set([...preferredColors, ...historyColors])],
    preferredSizes: [...new Set(preferredSizes.map((s) => String(s).toUpperCase()))],
    preferredOccasions: [...new Set([...preferredOccasions, ...historyOccasions])],
    historyCategories,
    historySizes: preferredSizes,
    historyOccasions,
    historyColors,
    hasEnoughData,
    viewedProductIds,
    wishlistProductIds: signals.wishlistProductIds,
    rentalProductIds: signals.rentalProductIds,
  };
}

/** Aggregate popularity counts per product id (string keys). */
export async function fetchPopularityCounts() {
  const counts = new Map();

  const bump = (id, n = 1) => {
    const key = String(id);
    counts.set(key, (counts.get(key) ?? 0) + n);
  };

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();

    const { data: interactions } = await supabase
      .from("product_interactions")
      .select("product_id, interaction_type");

    for (const row of interactions ?? []) {
      const weight =
        row.interaction_type === "rent" ? 3 : row.interaction_type === "wishlist" ? 2 : 1;
      bump(row.product_id, weight);
    }

    const { data: wishlist } = await supabase.from("wishlist").select("product_id");
    for (const w of wishlist ?? []) bump(w.product_id, 2);

    const { data: rentals } = await supabase.from("rentals").select("product_id");
    for (const r of rentals ?? []) bump(r.product_id, 3);
  }

  const orders = await prisma.order.groupBy({
    by: ["productId"],
    _count: { productId: true },
    where: { status: { in: [...ACTIVE_ORDER_STATUSES, "RETURNED"] } },
  });
  for (const o of orders) bump(o.productId, o._count.productId * 2);

  return counts;
}

export async function logRecommendations(userId, items, recommendationType) {
  if (!items?.length || !isSupabaseConfigured()) return;

  const supabase = getSupabaseAdmin();
  const rows = items.slice(0, 20).map((item) => ({
    user_id: userId ?? null,
    product_id: String(item.product.id),
    recommendation_type: recommendationType,
    score: item.score ?? 0,
  }));

  await supabase.from("recommendation_logs").insert(rows);
}

export async function upsertUserPreferencesFromHistory(userId, profile) {
  if (!userId || !isSupabaseConfigured()) return;

  const supabase = getSupabaseAdmin();
  await supabase.from("user_preferences").upsert(
    {
      user_id: userId,
      preferred_categories: profile.preferredCategories,
      preferred_colors: profile.preferredColors,
      preferred_sizes: profile.preferredSizes,
      preferred_occasions: profile.preferredOccasions,
    },
    { onConflict: "user_id" },
  );
}

export { parseSizes, toDateOnly };
