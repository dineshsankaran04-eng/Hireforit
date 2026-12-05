import { sql } from "./helpers/auth";

/** Clears rate-limit counters in the local database so repeated test runs from one IP aren't blocked. */
export default function globalSetup() {
  try {
    sql("truncate public.rate_limits");
  } catch {
    console.warn("Local Supabase isn't running; auth tests will fail. Start it with `npm run db:start`.");
  }
}
