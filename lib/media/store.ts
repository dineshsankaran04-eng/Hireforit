import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { contentTypeForKey, isMediaKey } from "./keys";

/**
 * Where images are stored.
 * - Production: the public Supabase Storage bucket "media" (written with the service
 *   role only). On Cloudflare, MEDIA_DRIVER=r2 uses the R2 bucket bound as MEDIA instead.
 * - Development (`next dev`) and browser tests (MEDIA_DRIVER=filesystem): a local
 *   `.media/` folder, which the demo data script also fills.
 */
export type MediaStore = {
  put(key: string, bytes: Uint8Array): Promise<void>;
  get(key: string): Promise<{ body: Uint8Array; contentType: string } | null>;
  delete(keys: string[]): Promise<void>;
};

type R2Like = {
  put(key: string, value: Uint8Array, options?: unknown): Promise<unknown>;
  get(key: string): Promise<{ arrayBuffer(): Promise<ArrayBuffer> } | null>;
  delete(keys: string | string[]): Promise<void>;
};

function r2Store(bucket: R2Like): MediaStore {
  return {
    async put(key, bytes) {
      await bucket.put(key, bytes, {
        httpMetadata: {
          contentType: contentTypeForKey(key),
          cacheControl: "public, max-age=31536000, immutable",
        },
      });
    },
    async get(key) {
      const obj = await bucket.get(key);
      return obj
        ? { body: new Uint8Array(await obj.arrayBuffer()), contentType: contentTypeForKey(key) }
        : null;
    },
    async delete(keys) {
      if (keys.length) await bucket.delete(keys);
    },
  };
}

function filesystemStore(): MediaStore {
  const root = () => `${process.cwd()}/.media`;
  return {
    async put(key, bytes) {
      const fs = await import("node:fs/promises");
      const path = `${root()}/${key}`;
      await fs.mkdir(path.slice(0, path.lastIndexOf("/")), { recursive: true });
      await fs.writeFile(path, bytes);
    },
    async get(key) {
      const fs = await import("node:fs/promises");
      try {
        return {
          body: new Uint8Array(await fs.readFile(`${root()}/${key}`)),
          contentType: contentTypeForKey(key),
        };
      } catch {
        return null;
      }
    },
    async delete(keys) {
      const fs = await import("node:fs/promises");
      await Promise.all(keys.map((k) => fs.rm(`${root()}/${k}`, { force: true })));
    },
  };
}

export const STORAGE_BUCKET = "media";

function supabaseStore(): MediaStore {
  const bucket = () => createSupabaseAdminClient().storage.from(STORAGE_BUCKET);
  return {
    async put(key, bytes) {
      const { error } = await bucket().upload(key, bytes, {
        contentType: contentTypeForKey(key),
        cacheControl: "31536000",
        upsert: false,
      });
      if (error) throw new Error(`Storage upload failed: ${error.message}`);
    },
    async get(key) {
      const { data, error } = await bucket().download(key);
      if (error || !data) return null;
      return { body: new Uint8Array(await data.arrayBuffer()), contentType: contentTypeForKey(key) };
    },
    async delete(keys) {
      if (!keys.length) return;
      const { error } = await bucket().remove(keys);
      if (error) throw new Error(`Storage delete failed: ${error.message}`);
    },
  };
}

function boundBucket(): R2Like | null {
  try {
    const env = getCloudflareContext().env as unknown as { MEDIA?: R2Like };
    return env.MEDIA ?? null;
  } catch {
    return null;
  }
}

function usesLocalFolder(): boolean {
  return process.env.MEDIA_DRIVER === "filesystem" || process.env.NODE_ENV !== "production";
}

/**
 * The public Supabase Storage address of an image when images live there, else null.
 * Lets /media redirect when NEXT_PUBLIC_MEDIA_BASE_URL hasn't been set.
 */
export function publicStorageUrl(key: string): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (usesLocalFolder() || process.env.MEDIA_DRIVER === "r2" || !base) return null;
  return `${base.replace(/\/$/, "")}/storage/v1/object/public/${STORAGE_BUCKET}/${key}`;
}

export function getMediaStore(): MediaStore {
  if (usesLocalFolder()) return filesystemStore();
  if (process.env.MEDIA_DRIVER !== "r2") return supabaseStore();
  const bucket = boundBucket();
  if (bucket) return r2Store(bucket);
  throw new Error("MEDIA_DRIVER=r2 but the R2 bucket binding MEDIA is missing.");
}

/** Guards against path tricks before any store call. */
export function assertMediaKey(key: string): void {
  if (!isMediaKey(key)) throw new Error("Invalid media key");
}
