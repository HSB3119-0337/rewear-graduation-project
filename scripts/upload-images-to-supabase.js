/**
 * Script: upload-images-to-supabase.js
 *
 * Mục đích:
 *   1. Upload toàn bộ ảnh sản phẩm từ public/uploads/ lên Supabase Storage (bucket "products")
 *   2. Cập nhật cột imageUrl trong bảng Product thành URL public Supabase
 *
 * Chạy từ thư mục gốc dự án:
 *   node scripts/upload-images-to-supabase.js
 *
 * Yêu cầu:
 *   - File backend/.env có SUPABASE_URL và SUPABASE_SERVICE_ROLE_KEY
 *   - Bucket "products" đã tạo trong Supabase Storage và set Public
 */

import { createClient } from "@supabase/supabase-js";
import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { config } from "dotenv";

// Load env từ backend/.env
const __dirname = path.dirname(fileURLToPath(import.meta.url));
config({ path: path.resolve(__dirname, "../backend/.env") });

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BUCKET = "products"; // tên bucket trong Supabase Storage
const UPLOADS_DIR = path.resolve(__dirname, "../public/uploads");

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

// Lấy MIME type từ đuôi file
function getMimeType(filename) {
  const ext = path.extname(filename).toLowerCase();
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  return "application/octet-stream";
}

// Đệ quy lấy tất cả file ảnh trong thư mục
function getAllImageFiles(dir) {
  const results = [];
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

  // Lấy tất cả file ảnh
  const imageFiles = getAllImageFiles(UPLOADS_DIR);
  console.log(`📸 Tìm thấy ${imageFiles.length} ảnh trong public/uploads/\n`);

  // Upload từng ảnh và build map: relative path → public URL
  // key: "/uploads/pro-office/pro-office-DCHIC-1.jpg"
  // value: "https://xxx.supabase.co/storage/v1/object/public/products/pro-office/pro-office-DCHIC-1.jpg"
  const urlMap = new Map();
  let uploadedCount = 0;
  let skippedCount = 0;

  for (const filePath of imageFiles) {
    // Relative path so với UPLOADS_DIR → subfolder/filename
    const relativePath = path.relative(UPLOADS_DIR, filePath).replace(/\\/g, "/");
    const dbRelativePath = `/uploads/${relativePath}`;
    const mimeType = getMimeType(filePath);

    // Kiểm tra file đã tồn tại trên Supabase chưa
    const { data: existing } = await supabase.storage
      .from(BUCKET)
      .list(path.dirname(relativePath).replace(/\\/g, "/"), {
        search: path.basename(relativePath),
      });

    const fileExists = existing?.some((f) => f.name === path.basename(relativePath));

    if (!fileExists) {
      const fileBuffer = fs.readFileSync(filePath);
      const { error } = await supabase.storage
        .from(BUCKET)
        .upload(relativePath, fileBuffer, {
          contentType: mimeType,
          upsert: true,
        });

      if (error) {
        console.error(`❌ Lỗi upload ${relativePath}: ${error.message}`);
        continue;
      }
      uploadedCount++;
      process.stdout.write(`✅ Uploaded: ${relativePath}\n`);
    } else {
      skippedCount++;
    }

    // Lấy public URL
    const { data } = supabase.storage.from(BUCKET).getPublicUrl(relativePath);
    urlMap.set(dbRelativePath, data.publicUrl);
  }

  console.log(`\n📊 Upload hoàn tất: ${uploadedCount} mới, ${skippedCount} đã tồn tại`);
  console.log(`\n🔄 Đang cập nhật imageUrl trong database...`);

  // Lấy tất cả sản phẩm từ database
  const products = await prisma.product.findMany({
    select: { id: true, imageUrl: true },
  });

  let updatedCount = 0;
  let notFoundCount = 0;

  for (const product of products) {
    const newUrl = urlMap.get(product.imageUrl);
    if (!newUrl) {
      console.warn(`⚠️  Không tìm thấy URL cho product #${product.id}: ${product.imageUrl}`);
      notFoundCount++;
      continue;
    }
    // Bỏ qua nếu đã là URL Supabase
    if (product.imageUrl.startsWith("https://")) {
      continue;
    }
    await prisma.product.update({
      where: { id: product.id },
      data: { imageUrl: newUrl },
    });
    updatedCount++;
  }

  console.log(`\n✅ Đã cập nhật ${updatedCount} sản phẩm trong database`);
  if (notFoundCount > 0) {
    console.log(`⚠️  ${notFoundCount} sản phẩm không tìm thấy ảnh tương ứng`);
  }

  console.log("\n🎉 Hoàn tất! Ảnh sản phẩm giờ được lưu trên Supabase Storage.");
  console.log("   Frontend sẽ load ảnh từ URL Supabase — bền vững, không bị mất khi Render restart.\n");
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error("❌ Lỗi:", e.message);
    await prisma.$disconnect();
    process.exit(1);
  });
