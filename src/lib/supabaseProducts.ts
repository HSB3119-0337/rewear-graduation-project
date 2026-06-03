import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";
import { type Product, type ProductStatus } from "@/lib/data";

// Ảnh bundled cho 6 sản phẩm seed (khi image_url trống trong DB)
import p1 from "@/assets/product-1.jpg";
import p2 from "@/assets/product-2.jpg";
import p3 from "@/assets/product-3.jpg";
import p4 from "@/assets/product-4.jpg";
import p5 from "@/assets/product-5.jpg";
import p6 from "@/assets/product-6.jpg";

const SEED_IMAGES: Record<string, string> = {
  "lib-silk-blouse": p1,
  "marc-black-midi": p2,
  "dchic-camel-coat": p3,
  "lib-linen-dress": p4,
  "marc-pink-slip": p5,
  "dchic-grey-blazer": p6,
};

type SupabaseProductRow = {
  id: string;
  name: string;
  brand: string;
  style_key: string;
  image_url: string;
  sizes: string[];
  material: string;
  condition: string;
  hygiene_date: string;
  occasion: string[];
  weather: string[];
  rent_price: number;
  retail_price: number;
  available: boolean;
  status: ProductStatus;
};

function mapRow(r: SupabaseProductRow): Product {
  const image = r.image_url || SEED_IMAGES[r.id] || "";
  return {
    id: r.id,
    name: r.name,
    brand: r.brand,
    styleKey: r.style_key,
    image,
    sizes: r.sizes ?? [],
    material: r.material,
    condition: r.condition,
    hygieneDate: r.hygiene_date,
    occasion: r.occasion ?? [],
    weather: r.weather ?? [],
    stationDistricts: [],
    rentPrice: r.rent_price,
    retailPrice: r.retail_price,
    available: r.available,
    status: r.status,
  };
}

/** Lấy tất cả sản phẩm từ Supabase (public read). */
export async function fetchProductsFromSupabase(): Promise<Product[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });
  if (error || !data) return [];
  return (data as SupabaseProductRow[]).map(mapRow);
}

/** Lấy ngẫu nhiên `n` sản phẩm từ Supabase. */
export async function fetchRandomProductsFromSupabase(n = 4): Promise<Product[]> {
  const all = await fetchProductsFromSupabase();
  if (!all.length) return [];
  const shuffled = [...all].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, n);
}
