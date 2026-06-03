import { prisma } from "../config/database.js";

export async function filterOptions() {
  const [occasions, weatherTags, brands, categories, sizeRows] = await Promise.all([
    prisma.productTag.findMany({
      where: { tagType: "OCCASION" },
      select: { tagValue: true },
      distinct: ["tagValue"],
    }),
    prisma.productTag.findMany({
      where: { tagType: "WEATHER" },
      select: { tagValue: true },
      distinct: ["tagValue"],
    }),
    prisma.product.findMany({
      select: { brand: true },
      distinct: ["brand"],
      orderBy: { brand: "asc" },
    }),
    prisma.product.findMany({
      select: { category: true },
      distinct: ["category"],
      orderBy: { category: "asc" },
    }),
    prisma.product.findMany({ select: { size: true } }),
  ]);

  const sizeSet = new Set();
  for (const row of sizeRows) {
    for (const s of String(row.size).split(",")) {
      const t = s.trim();
      if (t) sizeSet.add(t);
    }
  }

  return {
    occasions: occasions.map((o) => o.tagValue),
    weatherTags: weatherTags.map((w) => w.tagValue),
    brands: brands.map((b) => b.brand),
    sizes: [...sizeSet].sort(),
    categories: categories.map((c) => c.category),
  };
}
