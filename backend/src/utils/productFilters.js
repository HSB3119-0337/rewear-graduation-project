export function productSizesMatch(sizeCsv, filterSize) {
  if (!filterSize) return true;
  const parts = String(sizeCsv)
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
  return parts.includes(String(filterSize).trim().toUpperCase());
}

/** Chuẩn hoá query district: CauGiay, cau-giay -> chứa keyword */
export function districtKeyword(param) {
  if (!param) return null;
  const p = String(param).toLowerCase().replace(/[^a-z0-9]+/g, "");
  const map = [
    { keys: ["caugiay", "cầugiấy"], label: "Cầu Giấy" },
    { keys: ["dongda", "đốngđa"], label: "Đống Đa" },
    { keys: ["haibatrung", "haibàtrưng"], label: "Hai Bà Trưng" },
    { keys: ["hoankiem", "hoànkiếm"], label: "Hoàn Kiếm" },
  ];
  for (const m of map) {
    if (m.keys.some((k) => p.includes(k.replace(/[^a-z0-9]/g, "")) || p === k)) {
      return m.label;
    }
  }
  return null;
}
