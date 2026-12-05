import "server-only";
import { parseServerEnv, type ServerEnv } from "./env";

/** Server-only secrets. Importing this from a client component fails the build. */
export function getServerEnv(): ServerEnv {
  return parseServerEnv(process.env);
}
