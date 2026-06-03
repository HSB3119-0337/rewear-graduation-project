/**
 * Rule-based recommendation scoring (MVP).
 * Adjust weights here when tuning — no ML yet.
 */

export const SCORE_WEIGHTS = {
  SAME_CATEGORY: 30,
  SAME_SIZE: 25,
  SAME_OCCASION: 20,
  SIMILAR_COLOR: 10,
  HIGH_POPULARITY: 10,
  AVAILABLE_ON_DATE: 50,
  SAME_STYLE_KEY: 15,
  WISHLIST_OR_RENT_HISTORY: 20,
  COMPLETE_LOOK_MATCH: 35,
};

/** Popularity threshold: interaction count at or above this gets HIGH_POPULARITY bonus. */
export const POPULARITY_THRESHOLD = 3;

const COLOR_KEYWORDS = {
  black: ["đen", "black"],
  white: ["trắng", "white", "cream", "kem"],
  red: ["đỏ", "red", "burgundy", "wine"],
  blue: ["xanh", "blue", "navy"],
  green: ["xanh lá", "green", "sage", "olive"],
  pink: ["hồng", "pink", "rose"],
  beige: ["beige", "nude", "camel", "nâu nhạt"],
  brown: ["nâu", "brown", "camel"],
  yellow: ["vàng", "yellow", "mustard"],
};

const OCCASION_TAG_VALUES = new Set(["work", "cafe", "wedding", "graduation_photo"]);

/**
 * Infer garment role from name/category for "Complete the Look".
 */
export function inferProductRole(product) {
  const text = `${product.name} ${product.category}`.toLowerCase();
  if (/đầm|váy|dress/.test(text)) return "dress";
  if (/túi|bag|clutch/.test(text)) return "handbag";
  if (/giày|shoe|sandal|boot/.test(text)) return "shoes";
  if (/vòng|necklace|earring|jewelry|trang sức/.test(text)) return "jewelry";
  if (/áo khoác|blazer|jacket|coat|dạ/.test(text)) return "outerwear";
  if (/áo|blouse|shirt|sơ mi/.test(text)) return "top";
  if (/quần|chân váy|skirt|trouser/.test(text)) return "bottom";
  return "general";
}

/** Complementary roles for a given anchor role. */
export const COMPLETE_LOOK_PARTNERS = {
  dress: ["handbag", "shoes", "jewelry", "outerwear"],
  top: ["bottom", "handbag", "jewelry"],
  bottom: ["top", "handbag", "shoes"],
  general: ["handbag", "shoes", "jewelry"],
};

export function extractColorHints(product) {
  const text = `${product.name} ${product.material}`.toLowerCase();
  const found = [];
  for (const [color, keywords] of Object.entries(COLOR_KEYWORDS)) {
    if (keywords.some((k) => text.includes(k))) found.push(color);
  }
  return found;
}

export function getOccasionTags(product) {
  return (product.tags ?? [])
    .filter((t) => t.tagType === "OCCASION")
    .map((t) => t.tagValue);
}

export function parseSizes(sizeField) {
  return String(sizeField ?? "")
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
}

export function sizesOverlap(a, b) {
  if (!a.length || !b.length) return false;
  const setB = new Set(b);
  return a.some((s) => setB.has(s));
}

export function colorsOverlap(a, b) {
  if (!a.length || !b.length) return false;
  const setB = new Set(b);
  return a.some((c) => setB.has(c));
}

export function occasionsOverlap(a, b) {
  if (!a.length || !b.length) return false;
  const setB = new Set(b);
  return a.some((o) => setB.has(o));
}

/**
 * Score a candidate product for personalized recommendations.
 * @param {object} ctx — user signals + optional selectedDate
 */
export function scoreForUser(ctx) {
  const {
    product,
    preferredCategories = [],
    preferredSizes = [],
    preferredOccasions = [],
    preferredColors = [],
    historyCategories = [],
    historySizes = [],
    historyOccasions = [],
    historyColors = [],
    popularityCount = 0,
    selectedDate = null,
    isAvailableOnDate = true,
    productStatus = "AVAILABLE",
  } = ctx;

  // Unavailable products are excluded entirely (caller should filter; score 0 if slipped through)
  if (productStatus !== "AVAILABLE") return 0;

  let score = 0;
  const categories = [...preferredCategories, ...historyCategories];
  const sizes = [...preferredSizes, ...historySizes];
  const occasions = [...preferredOccasions, ...historyOccasions];
  const colors = [...preferredColors, ...historyColors];

  if (categories.includes(product.category)) {
    score += SCORE_WEIGHTS.SAME_CATEGORY;
  }

  const productSizes = parseSizes(product.size);
  if (sizesOverlap(productSizes, sizes)) {
    score += SCORE_WEIGHTS.SAME_SIZE;
  }

  const productOccasions = getOccasionTags(product);
  if (occasionsOverlap(productOccasions, occasions)) {
    score += SCORE_WEIGHTS.SAME_OCCASION;
  }

  const productColors = extractColorHints(product);
  if (colorsOverlap(productColors, colors)) {
    score += SCORE_WEIGHTS.SIMILAR_COLOR;
  }

  if (popularityCount >= POPULARITY_THRESHOLD) {
    score += SCORE_WEIGHTS.HIGH_POPULARITY;
  }

  if (selectedDate && isAvailableOnDate) {
    score += SCORE_WEIGHTS.AVAILABLE_ON_DATE;
  }

  return score;
}

/**
 * Score similarity to a source product (product detail page).
 */
export function scoreSimilarity(source, candidate, ctx = {}) {
  const { popularityCount = 0, preferredSizes = [] } = ctx;

  if (candidate.status !== "AVAILABLE") return 0;
  if (candidate.id === source.id) return 0;

  let score = 0;

  if (candidate.category === source.category) {
    score += SCORE_WEIGHTS.SAME_CATEGORY;
  }

  if (candidate.styleKey === source.styleKey) {
    score += SCORE_WEIGHTS.SAME_STYLE_KEY;
  }

  const srcOcc = getOccasionTags(source);
  const candOcc = getOccasionTags(candidate);
  if (occasionsOverlap(srcOcc, candOcc)) {
    score += SCORE_WEIGHTS.SAME_OCCASION;
  }

  const srcColors = extractColorHints(source);
  const candColors = extractColorHints(candidate);
  if (colorsOverlap(srcColors, candColors)) {
    score += SCORE_WEIGHTS.SIMILAR_COLOR;
  }

  const srcSizes = parseSizes(source.size);
  const candSizes = parseSizes(candidate.size);
  if (sizesOverlap(srcSizes, candSizes) || sizesOverlap(candSizes, preferredSizes)) {
    score += SCORE_WEIGHTS.SAME_SIZE;
  }

  if (popularityCount >= POPULARITY_THRESHOLD) {
    score += SCORE_WEIGHTS.HIGH_POPULARITY;
  }

  return score;
}

/**
 * Score complementary items for "Complete the Look".
 */
export function scoreCompleteLook(anchor, candidate) {
  if (candidate.status !== "AVAILABLE") return 0;
  if (candidate.id === anchor.id) return 0;

  const anchorRole = inferProductRole(anchor);
  const candidateRole = inferProductRole(candidate);
  const partners = COMPLETE_LOOK_PARTNERS[anchorRole] ?? COMPLETE_LOOK_PARTNERS.general;

  if (!partners.includes(candidateRole)) return 0;

  let score = SCORE_WEIGHTS.COMPLETE_LOOK_MATCH;

  if (candidate.styleKey === anchor.styleKey) {
    score += SCORE_WEIGHTS.SAME_STYLE_KEY;
  }

  const anchorOcc = getOccasionTags(anchor);
  const candOcc = getOccasionTags(candidate);
  if (occasionsOverlap(anchorOcc, candOcc)) {
    score += SCORE_WEIGHTS.SAME_OCCASION;
  }

  if (colorsOverlap(extractColorHints(anchor), extractColorHints(candidate))) {
    score += SCORE_WEIGHTS.SIMILAR_COLOR;
  }

  return score;
}

/**
 * Trending score from aggregated signals.
 */
export function scoreTrending(popularityCount) {
  return popularityCount * 5 + (popularityCount >= POPULARITY_THRESHOLD ? SCORE_WEIGHTS.HIGH_POPULARITY : 0);
}

export { OCCASION_TAG_VALUES };
