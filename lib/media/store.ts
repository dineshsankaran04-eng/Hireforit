import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { contentTypeForKey, isMediaKey } from "./keys";

/**
 * Where images are stored.
 * - Production on Cloudflare: the R2 bucket bound as MEDIA.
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

function boundBucket(): R2Like | null {
  try {
    const env = getCloudflareContext().env as unknown as { MEDIA?: R2Like };
    return env.MEDIA ?? null;
  } catch {
    return null;
  }
}

export function getMediaStore(): MediaStore {
  if (process.env.MEDIA_DRIVER === "filesystem" || process.env.NODE_ENV !== "production") {
    return filesystemStore();
  }
  const bucket = boundBucket();
  if (bucket) return r2Store(bucket);
  throw new Error("Image storage is not configured (R2 bucket binding MEDIA is missing).");
}

/** Guards against path tricks before any store call. */
export function assertMediaKey(key: string): void {
  if (!isMediaKey(key)) throw new Error("Invalid media key");
}
