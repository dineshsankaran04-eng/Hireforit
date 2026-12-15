import { z } from "zod";

/*
 * Zod 4 normally probes `new Function("")` to compile faster validators. Our
 * Content-Security-Policy blocks eval, so in the browser the probe only produces a CSP
 * report. Jitless mode skips it; validation results are identical.
 * Import `z` from here (not from "zod") so this runs before any schema is built.
 */
z.config({ jitless: true });

export { z };
