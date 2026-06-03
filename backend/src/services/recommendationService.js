import {
  scoreForUser,
  scoreSimilarity,
  scoreCompleteLook,
  scoreTrending,
} from "./recommendationScoring.js";
import {
  fetchAvailableProducts,
  fetchProductById,
  fetchReservedProductIdsForDate,
  buildUserPreferenceProfile,
  fetchPopularityCounts,
  logRecommendations,
  upsertUserPreferencesFromHistory,
} from "../repositories/recommendationRepository.js";

const DEFAULT_LIMIT = 8;

function rankProducts(products, scoreFn, limit = DEFAULT_LIMIT) {
  const scored = products
    .map((product) => ({ product, score: scoreFn(product) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit);
}

function formatItems(scored) {
  return scored.map(({ product, score }) => ({
    product,
    score,
  }));
}

/**
 * Recommended for You — personalized; falls back to trending when sparse data.
 */
export async function getRecommendedForUser(userId, limit = DEFAULT_LIMIT) {
  const products = await fetchAvailableProducts();
  const popularity = await fetchPopularityCounts();

  if (!userId) {
    return getTrendingRentals(limit);
  }

  const profile = await buildUserPreferenceProfile(userId);

  if (!profile.hasEnoughData) {
    return getTrendingRentals(limit);
  }

  await upsertUserPreferencesFromHistory(userId, profile);

  const scored = rankProducts(products, (product) => {
    const pop = popularity.get(String(product.id)) ?? 0;
    const inHistory =
      profile.rentalProductIds.includes(String(product.id)) ||
      profile.wishlistProductIds.includes(String(product.id));

    let score = scoreForUser({
      product,
      preferredCategories: profile.preferredCategories,
      preferredSizes: profile.preferredSizes,
      preferredOccasions: profile.preferredOccasions,
      preferredColors: profile.preferredColors,
      historyCategories: profile.historyCategories,
      historySizes: profile.historySizes,
      historyOccasions: profile.historyOccasions,
      historyColors: profile.historyColors,
      popularityCount: pop,
      productStatus: product.status,
    });

    if (inHistory) score += 20;
    return score;
  }, limit);

  const items = formatItems(scored);
  await logRecommendations(userId, items, "for_you");
  return { items, fallback: false };
}

/**
 * Similar Items — product detail page.
 */
export async function getSimilarItems(productId, userId, limit = DEFAULT_LIMIT) {
  const source = await fetchProductById(Number(productId));
  if (!source) return { items: [], fallback: false };

  const products = await fetchAvailableProducts();
  const popularity = await fetchPopularityCounts();
  const profile = userId ? await buildUserPreferenceProfile(userId) : null;

  const scored = rankProducts(
    products.filter((p) => p.id !== source.id),
    (candidate) =>
      scoreSimilarity(source, candidate, {
        popularityCount: popularity.get(String(candidate.id)) ?? 0,
        preferredSizes: profile?.preferredSizes ?? [],
      }),
    limit,
  );

  const items = formatItems(scored);
  await logRecommendations(userId, items, "similar");
  return { items, fallback: false };
}

/**
 * Complete the Look — complementary accessories / pieces.
 */
export async function getCompleteLook(productId, limit = 6) {
  const anchor = await fetchProductById(Number(productId));
  if (!anchor) return { items: [], fallback: false };

  const products = await fetchAvailableProducts();

  const scored = rankProducts(
    products,
    (candidate) => scoreCompleteLook(anchor, candidate),
    limit,
  );

  const items = formatItems(scored);
  await logRecommendations(null, items, "complete_look");
  return { items, fallback: false };
}

/**
 * Trending Rentals — views, wishlist, rentals aggregate.
 */
export async function getTrendingRentals(limit = DEFAULT_LIMIT) {
  const products = await fetchAvailableProducts();
  const popularity = await fetchPopularityCounts();

  const scored = products
    .map((product) => ({
      product,
      score: scoreTrending(popularity.get(String(product.id)) ?? 0),
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  // If no interaction data yet, return newest available products as mock fallback
  const items =
    scored.length > 0
      ? scored.slice(0, limit)
      : products
          .slice(-limit)
          .reverse()
          .map((product, i) => ({ product, score: limit - i }));

  return { items: formatItems(items), fallback: scored.length === 0 };
}

/**
 * Available for Your Date — only products free on selectedDate.
 */
export async function getAvailableRecommendations(userId, selectedDate, limit = DEFAULT_LIMIT) {
  if (!selectedDate || !/^\d{4}-\d{2}-\d{2}$/.test(selectedDate)) {
    return { items: [], fallback: false, error: "INVALID_DATE" };
  }

  const products = await fetchAvailableProducts();
  const reserved = await fetchReservedProductIdsForDate(selectedDate);
  const popularity = await fetchPopularityCounts();
  const profile = userId ? await buildUserPreferenceProfile(userId) : null;

  const available = products.filter((p) => !reserved.has(String(p.id)));

  if (!available.length) {
    return { items: [], fallback: true, selectedDate };
  }

  const scored = rankProducts(available, (product) => {
    let score = scoreForUser({
      product,
      preferredCategories: profile?.preferredCategories ?? [],
      preferredSizes: profile?.preferredSizes ?? [],
      preferredOccasions: profile?.preferredOccasions ?? [],
      preferredColors: profile?.preferredColors ?? [],
      historyCategories: profile?.historyCategories ?? [],
      historySizes: profile?.historySizes ?? [],
      historyOccasions: profile?.historyOccasions ?? [],
      historyColors: profile?.historyColors ?? [],
      popularityCount: popularity.get(String(product.id)) ?? 0,
      selectedDate,
      isAvailableOnDate: true,
      productStatus: product.status,
    });
    // Date availability is the primary signal for this endpoint
    if (score === 0) score = 10;
    return score;
  }, limit);

  const items = formatItems(scored);
  await logRecommendations(userId, items, "available_date");
  return { items, fallback: false, selectedDate };
}

/**
 * Wardrobe: recommendations from rental history + subscription credits hint.
 */
export async function getWardrobeRecommendations(userId, remainingCredits, limit = DEFAULT_LIMIT) {
  const base = await getRecommendedForUser(userId, limit);

  return {
    ...base,
    remainingCredits: remainingCredits ?? null,
    message:
      remainingCredits != null && remainingCredits > 0
        ? `Bạn còn ${remainingCredits} lượt thuê trong gói — gợi ý dưới đây phù hợp gu của bạn.`
        : null,
  };
}
