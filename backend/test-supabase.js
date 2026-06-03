import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const bucketName = process.env.SUPABASE_KYC_BUCKET || "kyc";

console.log("Testing Supabase Storage connection...");
console.log("URL:", supabaseUrl ? "✓ Set" : "✗ Not set");
console.log("Service Key:", supabaseServiceKey ? "✓ Set" : "✗ Not set");
console.log("Bucket:", bucketName);

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("❌ Missing Supabase credentials in .env file");
  process.exit(1);
}

try {
  const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  console.log("\nTesting bucket access...");
  
  // List buckets to check access
  const { data: buckets, error: listError } = await supabase.storage.listBuckets();
  
  if (listError) {
    console.error("❌ Error listing buckets:", listError.message);
    console.error("Details:", listError);
  } else {
    console.log("✓ Successfully connected to Supabase Storage");
    console.log("Available buckets:", buckets.map(b => b.name));
    
    // Check if our bucket exists
    const ourBucket = buckets.find(b => b.name === bucketName);
    if (ourBucket) {
      console.log(`✓ Bucket "${bucketName}" exists`);
      console.log("Bucket details:", {
        id: ourBucket.id,
        name: ourBucket.name,
        public: ourBucket.public,
        createdAt: ourBucket.created_at,
      });
    } else {
      console.log(`⚠ Bucket "${bucketName}" not found. You need to create it in Supabase Dashboard.`);
    }
  }
  
} catch (error) {
  console.error("❌ Unexpected error:", error);
  console.error("Stack:", error.stack);
}

console.log("\nTest completed.");