// Copies images to the Supabase Storage bucket "media" of the project in .env.local:
// the demo images (supabase/seed-media) and anything uploaded while developing
// locally (.media/). Files already there are left as they are. Uses the
// service-role key from .env.local; nothing is printed except file counts.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { createClient } from "@supabase/supabase-js";

const KEY = /^(avatars|portfolio|services|experiences)\/[0-9a-f-]{36}\/[0-9a-f-]{36}-(d|t)\.(webp|jpg)$/;

function readEnv() {
  if (!existsSync(".env.local")) throw new Error(".env.local not found. Run from the project folder.");
  const env = {};
  for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z_]+)=(.*)$/);
    if (m) env[m[1]] = m[2].trim().replace(/^"|"$/g, "");
  }
  return env;
}

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* walk(path);
    else yield path;
  }
}

const env = readEnv();
if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
  console.error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env.local.");
  process.exit(1);
}
const bucket = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
}).storage.from("media");

let uploaded = 0;
let existing = 0;
let failed = 0;
for (const root of ["supabase/seed-media", ".media"]) {
  if (!existsSync(root)) continue;
  for (const file of walk(root)) {
    const key = relative(root, file).split("\\").join("/");
    if (!KEY.test(key)) continue;
    const { error } = await bucket.upload(key, readFileSync(file), {
      contentType: key.endsWith(".webp") ? "image/webp" : "image/jpeg",
      cacheControl: "31536000",
      upsert: false,
    });
    if (!error) uploaded++;
    else if (/exists|Duplicate/i.test(error.message)) existing++;
    else {
      failed++;
      console.error(`${key}: ${error.message}`);
    }
  }
}
console.log(`Uploaded ${uploaded}, already there ${existing}, failed ${failed}.`);
process.exit(failed ? 1 : 0);
