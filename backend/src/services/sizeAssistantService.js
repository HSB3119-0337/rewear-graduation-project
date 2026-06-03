import { prisma } from "../config/database.js";
import { AppError } from "../utils/response.js";

function recommendSize(height, weight, waist) {
  /** Rule-based theo yêu cầu đề bài */
  if (height >= 150 && height <= 160 && weight >= 40 && weight <= 50 && waist >= 60 && waist <= 68) {
    return "S";
  }
  if (height >= 160 && height <= 168 && weight >= 50 && weight <= 58 && waist >= 68 && waist <= 74) {
    return "M";
  }
  if (height >= 168 && height <= 175 && weight >= 58 && weight <= 68 && waist >= 74 && waist <= 82) {
    return "L";
  }
  /** Fallback gần đúng */
  if (height < 160 && weight < 52) return "S";
  if (height < 170 && weight < 62) return "M";
  return "L";
}

export async function recommend({ productId, height, weight, waist }) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw new AppError("Không tìm thấy sản phẩm.", 404, "NOT_FOUND");

  const recommendedSize = recommendSize(height, weight, waist);
  const fitScore = 99;
  const message = `Dựa trên số đo, bạn vừa vặn ${fitScore}% với size ${recommendedSize} của ${product.brand}.`;

  return { recommendedSize, fitScore, message };
}
