import p1 from "@/assets/product-1.jpg";
import p2 from "@/assets/product-2.jpg";
import p3 from "@/assets/product-3.jpg";
import p4 from "@/assets/product-4.jpg";
import p5 from "@/assets/product-5.jpg";
import p6 from "@/assets/product-6.jpg";

export type ProductStatus = "Available" | "Rented" | "Coming Soon";

export type Product = {
  id: string;
  name: string;
  brand: string;
  styleKey: string;
  image: string;
  sizes: string[];
  material: string;
  condition: string;
  hygieneDate: string;
  occasion: string[];
  weather: string[];
  /** Quận có REWEAR Station nhận món này — tách khỏi "dịp" trong bộ lọc */
  stationDistricts: string[];
  rentPrice: number;
  retailPrice: number;
  available: boolean;
  /** Trạng thái hiển thị 3 mức: Available / Rented / Coming Soon. Có thể không có ở dữ liệu cũ. */
  status?: ProductStatus;
};

export function getProductStatus(p: Product): ProductStatus {
  if (p.status) return p.status;
  return p.available ? "Available" : "Rented";
}

export const products: Product[] = [
  {
    id: "lib-silk-blouse",
    name: "Áo lụa cổ tròn",
    brand: "Libé",
    styleKey: "PRO_OFFICE",
    image: p1,
    sizes: ["S", "M", "L"],
    material: "Lụa tơ tằm 100%",
    condition: "Như mới · 95%",
    hygieneDate: "05/05/2026",
    occasion: ["Đi làm", "Cafe"],
    weather: ["Mùa hè", "Mùa nồm"],
    stationDistricts: ["Cầu Giấy", "Hoàn Kiếm"],
    rentPrice: 180000,
    retailPrice: 1450000,
    available: true,
  },
  {
    id: "marc-black-midi",
    name: "Đầm midi dây mảnh",
    brand: "Marc",
    styleKey: "PRO_EVENT",
    image: p2,
    sizes: ["XS", "S", "M"],
    material: "Crepe cao cấp",
    condition: "Như mới · 98%",
    hygieneDate: "06/05/2026",
    occasion: ["Dự tiệc cưới", "Chụp ảnh kỷ yếu"],
    weather: ["Mùa hè"],
    stationDistricts: ["Hai Bà Trưng", "Hoàn Kiếm"],
    rentPrice: 320000,
    retailPrice: 2890000,
    available: true,
  },
  {
    id: "dchic-camel-coat",
    name: "Áo dạ camel cổ ve",
    brand: "Dchic",
    styleKey: "PRO_OFFICE",
    image: p3,
    sizes: ["S", "M", "L"],
    material: "Dạ lông cừu",
    condition: "Tốt · 90%",
    hygieneDate: "02/05/2026",
    occasion: ["Đi làm"],
    weather: ["Mùa đông"],
    stationDistricts: ["Đống Đa", "Cầu Giấy"],
    rentPrice: 450000,
    retailPrice: 3990000,
    available: true,
  },
  {
    id: "lib-linen-dress",
    name: "Đầm linen suông",
    brand: "Libé",
    styleKey: "GO_TRENDY",
    image: p4,
    sizes: ["S", "M"],
    material: "Linen Bỉ",
    condition: "Như mới · 96%",
    hygieneDate: "07/05/2026",
    occasion: ["Cafe", "Đi làm"],
    weather: ["Mùa hè", "Mùa nồm"],
    stationDistricts: ["Cầu Giấy", "Đống Đa"],
    rentPrice: 220000,
    retailPrice: 1690000,
    available: true,
  },
  {
    id: "marc-pink-slip",
    name: "Đầm slip lụa hồng",
    brand: "Marc",
    styleKey: "PRO_EVENT",
    image: p5,
    sizes: ["XS", "S"],
    material: "Lụa satin",
    condition: "Như mới · 97%",
    hygieneDate: "04/05/2026",
    occasion: ["Dự tiệc cưới", "Chụp ảnh kỷ yếu"],
    weather: ["Mùa hè"],
    stationDistricts: ["Hai Bà Trưng"],
    rentPrice: 280000,
    retailPrice: 2390000,
    available: false,
  },
  {
    id: "dchic-grey-blazer",
    name: "Blazer xám tối giản",
    brand: "Dchic",
    styleKey: "PRO_OFFICE",
    image: p6,
    sizes: ["S", "M", "L"],
    material: "Len pha viscose",
    condition: "Tốt · 92%",
    hygieneDate: "03/05/2026",
    occasion: ["Đi làm"],
    weather: ["Mùa đông", "Mùa nồm"],
    stationDistricts: ["Hoàn Kiếm", "Đống Đa", "Cầu Giấy"],
    rentPrice: 260000,
    retailPrice: 2190000,
    available: true,
  },
];

export const stations = [
  { id: "cg-01", name: "REWEAR x The Hidden Cafe", district: "Cầu Giấy", address: "12 Trần Thái Tông" },
  { id: "dd-01", name: "REWEAR x Tranquil Books", district: "Đống Đa", address: "34 Nguyên Hồng" },
  { id: "hbt-01", name: "REWEAR x Loft Studio", district: "Hai Bà Trưng", address: "8 Tăng Bạt Hổ" },
  { id: "hk-01", name: "REWEAR x Maison 1928", district: "Hoàn Kiếm", address: "22 Lý Thường Kiệt" },
];

export const formatVnd = (n: number) =>
  n.toLocaleString("vi-VN") + "₫";

export type ProductReview = { author: string; rating: number; text: string };

export const reviewsByProductId: Record<string, ProductReview[]> = {
  "lib-silk-blouse": [
    { author: "Thu Hà", rating: 5, text: "Lụa mát, form chuẩn đi làm. Tem vệ sinh rõ ràng nên rất yên tâm." },
    { author: "Lan Anh", rating: 4, text: "Size S vừa như đo. Station Cầu Giấy nhận nhanh." },
  ],
  "marc-black-midi": [
    { author: "Minh Ngọc", rating: 5, text: "Đầm đẹp cho tiệc, chất crepe không nhăn." },
  ],
  "dchic-camel-coat": [
    { author: "Quỳnh Chi", rating: 5, text: "Áo dạ ấm, mùi sạch. Đáng thuê cho mùa đông Hà Nội." },
  ],
  "lib-linen-dress": [
    { author: "Hải Yến", rating: 4, text: "Linen Bỉ mát, hơi dễ nhăn nhưng đúng chất tự nhiên." },
  ],
  "marc-pink-slip": [
    { author: "An Nhiên", rating: 5, text: "Màu và dáng rất xinh cho kỷ yếu." },
  ],
  "dchic-grey-blazer": [
    { author: "Phương Mai", rating: 5, text: "Blazer form minimalist, mặc đi làm sang mà không già." },
  ],
};
