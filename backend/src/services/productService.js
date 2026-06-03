import { prisma } from "../config/database.js";
import { productSizesMatch } from "../utils/productFilters.js";
import { omitUndefined } from "../utils/object.js";

function tagWhere(type, value) {
  if (!value) return null;
  return {
    tags: {
      some: { tagType: type, tagValue: value },
    },
  };
}

export async function listProducts(query) {
  const { occasion, weather, brand, size, category, styleKey, available } = query;

  const and = [];
  if (available === true) and.push({ status: "AVAILABLE" });
  if (available === false) and.push({ status: { not: "AVAILABLE" } });

  const occ = tagWhere("OCCASION", occasion);
  if (occ) and.push(occ);

  const we = tagWhere("WEATHER", weather);
  if (we) and.push(we);

  if (brand) and.push({ brand });
  if (category) and.push({ category });
  if (styleKey) and.push({ styleKey });

  const rows = await prisma.product.findMany({
    where: and.length ? { AND: and } : undefined,
    include: { tags: true },
    orderBy: { id: "asc" },
  });

  const filtered = size ? rows.filter((p) => productSizesMatch(p.size, size)) : rows;
  return filtered;
}

export async function getProduct(id) {
  return prisma.product.findUnique({
    where: { id },
    include: { tags: true },
  });
}

export async function adminCreateProduct(body) {
  return prisma.product.create({
    data: {
      name: body.name,
      brand: body.brand,
      category: body.category,
      size: body.size,
      material: body.material,
      conditionPercent: body.conditionPercent,
      status: body.status || "AVAILABLE",
      hygieneStatus: body.hygieneStatus || "PENDING_CLEANING",
      imageUrl: body.imageUrl,
      description: body.description,
    },
  });
}

export async function adminUpdateProduct(id, body) {
  return prisma.product.update({
    where: { id },
    data: omitUndefined({
      name: body.name,
      brand: body.brand,
      category: body.category,
      size: body.size,
      material: body.material,
      conditionPercent: body.conditionPercent,
      status: body.status,
      hygieneStatus: body.hygieneStatus,
      imageUrl: body.imageUrl,
      description: body.description,
    }),
  });
}

export async function adminDeleteProduct(id) {
  await prisma.product.delete({ where: { id } });
}
