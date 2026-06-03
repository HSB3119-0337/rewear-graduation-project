import { type Product, type ProductStatus } from "@/lib/data";
import { getApiBaseUrl } from "@/lib/api";

export type ApiProductTag = {
  id: number;
  productId: number;
  tagType: "OCCASION" | "WEATHER" | "BRAND" | "STYLE";
  tagValue: string;
};

export type ApiProduct = {
  id: number;
  name: string;
  brand: string;
  category: string;
  styleKey: "PRO_OFFICE" | "PRO_EVENT" | "GO_TRENDY" | "LOCAL_VIBE";
  size: string;
  material: string;
  conditionPercent: number;
  status: "AVAILABLE" | "RENTED" | "CLEANING" | "UNAVAILABLE";
  hygieneStatus: "CLEANED" | "PENDING_CLEANING" | "FAILED";
  lastHygieneCheck: string | null;
  imageUrl: string;
  description: string | null;
  tags: ApiProductTag[];
};

const occasionLabelByValue: Record<string, string> = {
  work: "Đi làm",
  cafe: "Cafe",
  wedding: "Dự tiệc cưới",
  graduation_photo: "Chụp ảnh kỷ yếu",
};

const weatherLabelByValue: Record<string, string> = {
  summer: "Mùa hè",
  winter: "Mùa đông",
  humid_season: "Mùa nồm",
  autumn: "Mùa thu",
};

function formatDateVn(value: string | null) {
  if (!value) return "--/--/----";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "--/--/----";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function conditionText(percent: number) {
  if (percent >= 96) return `Như mới · ${percent}%`;
  if (percent >= 90) return `Tốt · ${percent}%`;
  return `Ổn · ${percent}%`;
}

function priceByStyle(styleKey: ApiProduct["styleKey"]) {
  if (styleKey === "PRO_EVENT") return 320000;
  if (styleKey === "PRO_OFFICE") return 260000;
  if (styleKey === "LOCAL_VIBE") return 220000;
  return 180000;
}

/** Resolve đường dẫn ảnh tương đối từ backend thành URL tuyệt đối.
 *  Ví dụ: /uploads/pro-office/img.jpg → https://rewear-style.onrender.com/uploads/pro-office/img.jpg
 */
function resolveImageUrl(imageUrl: string): string {
  if (!imageUrl) return "";
  // Nếu đã là URL tuyệt đối (http/https) thì giữ nguyên
  if (/^https?:\/\//i.test(imageUrl)) return imageUrl;
  // Lấy base URL của backend (bỏ phần /api ở cuối nếu có)
  const apiBase = getApiBaseUrl().replace(/\/api\/?$/, "");
  return `${apiBase}${imageUrl.startsWith("/") ? "" : "/"}${imageUrl}`;
}

export function mapApiProductToUi(p: ApiProduct): Product {
  const sizes = p.size
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const occasion = p.tags
    .filter((t) => t.tagType === "OCCASION")
    .map((t) => occasionLabelByValue[t.tagValue] ?? t.tagValue);

  const weather = p.tags
    .filter((t) => t.tagType === "WEATHER")
    .map((t) => weatherLabelByValue[t.tagValue] ?? t.tagValue);

  const rentPrice = priceByStyle(p.styleKey);

  let status: ProductStatus;
  if (p.status === "AVAILABLE") status = "Available";
  else if (p.status === "RENTED") status = "Rented";
  else status = "Coming Soon";

  return {
    id: String(p.id),
    name: p.name,
    brand: p.brand,
    styleKey: p.styleKey,
    image: resolveImageUrl(p.imageUrl),
    sizes: sizes.length ? sizes : ["S", "M", "L"],
    material: p.material,
    condition: conditionText(p.conditionPercent),
    hygieneDate: formatDateVn(p.lastHygieneCheck),
    occasion: occasion.length ? occasion : ["Đi làm"],
    weather: weather.length ? weather : ["Mùa hè"],
    stationDistricts: [],
    rentPrice,
    retailPrice: rentPrice * 8,
    available: p.status === "AVAILABLE",
    status,
  };
}

export const occasionValueByLabel: Record<string, string> = Object.fromEntries(
  Object.entries(occasionLabelByValue).map(([k, v]) => [v, k]),
);

export const weatherValueByLabel: Record<string, string> = Object.fromEntries(
  Object.entries(weatherLabelByValue).map(([k, v]) => [v, k]),
);

