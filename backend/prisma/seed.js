import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const prisma = new PrismaClient();

const sourceImagesPath = path.resolve(__dirname, "../../REWEAR/REWEAR");
const publicUploadsPath = path.resolve(__dirname, "../../public/uploads");

const styleMapping = {
  "Nhóm 1 Professional Chic (Key PRO-OFFICE)": {
    key: "PRO_OFFICE",
    folder: "pro-office",
    occasion: ["work"],
    weather: ["winter", "summer", "humid_season"],
  },
  "Nhóm 2 Modern Feminine (Key PRO-EVENT)": {
    key: "PRO_EVENT",
    folder: "pro-event",
    occasion: ["wedding", "graduation_photo"],
    weather: ["summer"],
  },
  "Nhóm 3 Gen Z Trendsetter (Key GO-TRENDY)": {
    key: "GO_TRENDY",
    folder: "go-trendy",
    occasion: ["cafe"],
    weather: ["summer"],
  },
  "Nhóm 4 Hanoi Heritage (Key LOCAL-VIBE)": {
    key: "LOCAL_VIBE",
    folder: "local-vibe",
    occasion: ["graduation_photo", "wedding"],
    weather: ["autumn", "winter"],
  },
};

function getFirstImageFromFolder(folderPath) {
  try {
    const files = fs.readdirSync(folderPath);
    const imageExtensions = [".jpg", ".jpeg", ".png", ".webp"];
    for (const file of files) {
      const ext = path.extname(file).toLowerCase();
      if (imageExtensions.includes(ext)) {
        return file;
      }
    }
    return null;
  } catch {
    return null;
  }
}

async function copyAndOrganizeImages() {
  console.log("📸 Đang tổ chức ảnh...");
  const products = [];
  let productId = 1;

  for (const [groupName, groupInfo] of Object.entries(styleMapping)) {
    const groupPath = path.join(sourceImagesPath, groupName);
    if (!fs.existsSync(groupPath)) continue;

    const brandFolders = fs.readdirSync(groupPath);
    for (const brandFolder of brandFolders) {
      const brandPath = path.join(groupPath, brandFolder);
      if (!fs.statSync(brandPath).isDirectory()) continue;

      const productFolders = fs.readdirSync(brandPath);
      for (const productFolder of productFolders) {
        const productPath = path.join(brandPath, productFolder);
        if (!fs.statSync(productPath).isDirectory()) continue;

        const firstImage = getFirstImageFromFolder(productPath);
        if (!firstImage) continue;

        const productName = productFolder.replace(/^\d+\.\s*/, "");
        const destFileName = `${groupInfo.folder}-${brandFolder}-${productId}${path.extname(firstImage)}`;
        const srcImagePath = path.join(productPath, firstImage);
        const destImagePath = path.join(publicUploadsPath, groupInfo.folder, destFileName);

        try {
          fs.copyFileSync(srcImagePath, destImagePath);
        } catch (e) {
          console.log(`⚠️ Không copy được ảnh: ${productName}`);
        }

        products.push({
          id: productId++,
          name: productName,
          brand: brandFolder,
          category: "Đồ",
          styleKey: groupInfo.key,
          size: "S,M,L",
          material: "Vải cao cấp",
          conditionPercent: 90 + Math.floor(Math.random() * 10),
          imageUrl: `/uploads/${groupInfo.folder}/${destFileName}`,
          description: `Sản phẩm ${productName} từ ${brandFolder}`,
          tags: groupInfo.occasion.map((o) => ({ type: "OCCASION", value: o }))
            .concat(groupInfo.weather.map((w) => ({ type: "WEATHER", value: w }))),
        });
      }
    }
  }

  console.log(`✅ Đã tổ chức ${products.length} sản phẩm`);
  return products;
}

async function main() {
  console.log("🌱 Bắt đầu seed database...");

  // 1. Tạo người dùng
  const passwordHash = await bcrypt.hash("Admin123!", 10);

  await prisma.user.upsert({
    where: { email: "admin@rewear.vn" },
    update: {},
    create: {
      fullName: "REWEAR Admin",
      email: "admin@rewear.vn",
      phone: "0900000001",
      passwordHash,
      role: "ADMIN",
      kycStatus: "APPROVED",
    },
  });

  await prisma.user.upsert({
    where: { email: "user@rewear.vn" },
    update: {},
    create: {
      fullName: "Nguyễn Minh Anh",
      email: "user@rewear.vn",
      phone: "0900000002",
      passwordHash: await bcrypt.hash("User123!", 10),
      role: "USER",
      kycStatus: "NOT_SUBMITTED",
    },
  });

  console.log("✅ Người dùng đã được tạo");

  // 2. Tạo gói thuê
  const go = await prisma.subscriptionPlan.upsert({
    where: { name: "GO" },
    update: {},
    create: {
      name: "GO",
      monthlyPrice: 349000,
      maxItemsPerMonth: 4,
      swapLimit: 4,
      targetUser: "Sinh viên",
      description: "Gói cơ bản cho sinh viên.",
    },
  });

  await prisma.subscriptionPlan.upsert({
    where: { name: "PRO" },
    update: {},
    create: {
      name: "PRO",
      monthlyPrice: 699000,
      maxItemsPerMonth: 8,
      swapLimit: 12,
      targetUser: "Phụ nữ công sở",
      description: "Gói linh hoạt cho người đi làm.",
    },
  });

  console.log("✅ Gói thuê đã được tạo");

  // 3. Tạo stations
  const stationsData = [
    {
      name: "REWEAR x The Hidden Cafe",
      district: "Cầu Giấy",
      address: "12 Trần Thái Tông",
      latitude: 21.0285,
      longitude: 105.8019,
      freeDelivery: true,
    },
    {
      name: "REWEAR x Tranquil Books",
      district: "Đống Đa",
      address: "34 Nguyên Hồng",
      latitude: 21.018,
      longitude: 105.8238,
      freeDelivery: true,
    },
    {
      name: "REWEAR x Loft Studio",
      district: "Hai Bà Trưng",
      address: "8 Tăng Bạt Hổ",
      latitude: 21.0173,
      longitude: 105.8551,
      freeDelivery: false,
    },
  ];

  for (const s of stationsData) {
    const existing = await prisma.station.findFirst({ where: { name: s.name } });
    if (!existing) {
      await prisma.station.create({ data: s });
    }
  }

  console.log("✅ Stations đã được tạo");

  // 4. Xóa dữ liệu cũ
  await prisma.productTag.deleteMany({});
  await prisma.hygieneLog.deleteMany({});
  await prisma.swap.deleteMany({});
  await prisma.order.deleteMany({});
  await prisma.product.deleteMany({});

  console.log("🗑️ Dữ liệu cũ đã được xóa");

  // 5. Tổ chức và tạo sản phẩm từ ảnh thật
  const products = await copyAndOrganizeImages();
  const now = new Date();

  for (const p of products) {
    const { id, tags, ...rest } = p;
    const product = await prisma.product.create({
      data: {
        ...rest,
        status: "AVAILABLE",
        hygieneStatus: "CLEANED",
        lastHygieneCheck: now,
        tags: { create: tags.map((t) => ({ tagType: t.type, tagValue: t.value })) },
      },
    });

    await prisma.hygieneLog.create({
      data: {
        productId: product.id,
        checkedDate: now,
        status: "CLEANED",
        note: "Kiểm định vệ sinh sinh học",
        createdBy: null,
      },
    });
  }

  // Thống kê
  const countByStyle = {
    PRO_OFFICE: products.filter((p) => p.styleKey === "PRO_OFFICE").length,
    PRO_EVENT: products.filter((p) => p.styleKey === "PRO_EVENT").length,
    GO_TRENDY: products.filter((p) => p.styleKey === "GO_TRENDY").length,
    LOCAL_VIBE: products.filter((p) => p.styleKey === "LOCAL_VIBE").length,
  };

  console.log("\n📊 Thống kê sản phẩm:");
  console.log("  - PRO-OFFICE:", countByStyle.PRO_OFFICE, "món (30%)");
  console.log("  - PRO-EVENT:", countByStyle.PRO_EVENT, "món (20%)");
  console.log("  - GO-TRENDY:", countByStyle.GO_TRENDY, "món (35%)");
  console.log("  - LOCAL-VIBE:", countByStyle.LOCAL_VIBE, "món (15%)");
  console.log(`  - Tổng cộng: ${products.length} món`);

  console.log("\n🌱 Seed hoàn tất thành công!");
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
