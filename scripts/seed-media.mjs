// Copies demo images (supabase/seed-media) into the local image folder (.media/),
// which `next dev` serves at /media. Local development only.
import { cpSync, existsSync } from "node:fs";

if (!existsSync("supabase/seed-media")) {
  console.error("supabase/seed-media not found. Run from the project folder.");
  process.exit(1);
}
cpSync("supabase/seed-media", ".media", { recursive: true });
console.log("Demo images copied to .media/");
