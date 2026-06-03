import { createClient } from "@supabase/supabase-js";
import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { config } from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
config({ path: path.resolve(__dirname, "../.env") });

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BUCKET = "products";
const UPLOADS_DIR = path.resolve(__dirname, "../../public/uploads");

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error("❌ Thiếu SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY trong backend/.env");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

const prisma = new PrismaClient({
  datasources: { db: { url: process.env.DATABASE_URL } },
});

function getMimeType(filename) {
  const ext = path.extname(filename).toLowerCase();
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  return "application/octet-stream";
}

function getAllImageFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...getAllImageFiles(fullPath));
    } else {
      const ext = path.extname(entry.name).toLowerCase();
      if ([".jpg", ".jpeg", ".png", ".webp"].includes(ext)) {
        results.push(fullPath);
      }
    }
  }
  return results;
}

async function ensureBucketExists() {
  const { data: buckets } = await supabase.storage.listBuckets();
  const exists = buckets?.some((b) => b.name === BUCKET);
  if (!exists) {
    console.log(`📦 Tạo bucket "${BUCKET}"...`);
    const { error } = await supabase.storage.createBucket(BUCKET, { public: true });
    if (error) {
      console.error(`❌ Không thể tạo bucket: ${error.message}`);
      process.exit(1);
    }
    console.log(`✅ Bucket "${BUCKET}" đã được tạo (public).`);
  } else {
    console.log(`✅ Bucket "${BUCKET}" đã tồn tại.`);
  }
}

async function main() {
  console.log("🚀 Bắt đầu upload ảnh lên Supabase Storage...\n");
  await ensureBucketExists();

  const imageFiles = getAllImageFiles(UPLOADS_DIR);
  console.log(`📸 Tìm thấy ${imageFiles.length} ảnh trong public/uploads/\n`);

  const urlMap = new Map();
  let uploadedCount = 0;
  let skippedCount = 0;

  for (const filePath of imageFiles) {
    const relativePath = path.relative(UPLOADS_DIR, filePath).replace(/\\/g, "/");
    const dbRelativePath = `/uploads/${relativePath}`;
    const mimeType = getMimeType(filePath);

    // Sanitize path for Supabase Storage by removing Vietnamese accents
    const sanitizedRelativePath = relativePath
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[đĐ]/g, (m) => (m === "đ" ? "d" : "D"));

    const { data: existing } = await supabase.storage
      .from(BUCKET)
      .list(path.dirname(sanitizedRelativePath).replace(/\\/g, "/"), {
        search: path.basename(sanitizedRelativePath),
      });

    const fileExists = existing?.some((f) => f.name === path.basename(sanitizedRelativePath));

    if (!fileExists) {
      const fileBuffer = fs.readFileSync(filePath);
      const { error } = await supabase.storage
        .from(BUCKET)
        .upload(sanitizedRelativePath, fileBuffer, {
          contentType: mimeType,
          upsert: true,
        });

      if (error) {
        console.error(`❌ Lỗi upload ${relativePath} (as ${sanitizedRelativePath}): ${error.message}`);
        continue;
      }
      uploadedCount++;
      process.stdout.write(`✅ Uploaded: ${relativePath} ➡️ ${sanitizedRelativePath}\n`);
    } else {
      skippedCount++;
    }

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(sanitizedRelativePath);
    urlMap.set(dbRelativePath, data.publicUrl);
  }

  console.log(`\n📊 Upload hoàn tất: ${uploadedCount} mới, ${skippedCount} đã tồn tại`);
  console.log(`\n🔄 Đang cập nhật imageUrl trong database...`);

  const products = await prisma.product.findMany({
    select: { id: true, imageUrl: true },
  });

  let updatedCount = 0;

  for (const product of products) {
    const newUrl = urlMap.get(product.imageUrl);
    if (!newUrl || product.imageUrl.startsWith("https://")) continue;
    
    await prisma.product.update({
      where: { id: product.id },
      data: { imageUrl: newUrl },
    });
    updatedCount++;
  }

  console.log(`\n✅ Đã cập nhật ${updatedCount} sản phẩm trong database`);
  console.log("\n🎉 Hoàn tất! Ảnh sản phẩm giờ được lưu trên Supabase Storage.");
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error("❌ Lỗi:", e.message);
    await prisma.$disconnect();
    process.exit(1);
  });
