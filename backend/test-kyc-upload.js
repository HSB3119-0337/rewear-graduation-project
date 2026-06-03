import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const bucketName = process.env.SUPABASE_KYC_BUCKET || "kyc";

console.log("Testing KYC upload to Supabase Storage...");

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("❌ Missing Supabase credentials in .env file");
  process.exit(1);
}

try {
  const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Create a test image buffer (small PNG)
  const testImageBuffer = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
    "base64"
  );

  const testUserId = 1;
  const timestamp = Date.now();
  const frontFileName = `${testUserId}/${timestamp}-front.png`;
  const backFileName = `${testUserId}/${timestamp}-back.png`;

  console.log("\nUploading test KYC documents...");
  console.log("Front file:", frontFileName);
  console.log("Back file:", backFileName);

  // Upload front image
  const { data: frontData, error: frontError } = await supabase.storage
    .from(bucketName)
    .upload(frontFileName, testImageBuffer, {
      contentType: "image/png",
      upsert: true,
    });

  if (frontError) {
    console.error("❌ Front upload error:", frontError.message);
  } else {
    console.log("✓ Front upload successful");
    console.log("Front file path:", frontData.path);
  }

  // Upload back image
  const { data: backData, error: backError } = await supabase.storage
    .from(bucketName)
    .upload(backFileName, testImageBuffer, {
      contentType: "image/png",
      upsert: true,
    });

  if (backError) {
    console.error("❌ Back upload error:", backError.message);
  } else {
    console.log("✓ Back upload successful");
    console.log("Back file path:", backData.path);
  }

  // Get public URL
  if (!frontError && !backError) {
    const { data: frontUrl } = supabase.storage
      .from(bucketName)
      .getPublicUrl(frontFileName);
    
    const { data: backUrl } = supabase.storage
      .from(bucketName)
      .getPublicUrl(backFileName);

    console.log("\nPublic URLs:");
    console.log("Front:", frontUrl.publicUrl);
    console.log("Back:", backUrl.publicUrl);
    
    console.log("\n⚠ Note: If bucket is private, these URLs may not be accessible without proper authentication.");
  }

} catch (error) {
  console.error("❌ Unexpected error:", error);
  console.error("Stack:", error.stack);
}

console.log("\nTest completed.");