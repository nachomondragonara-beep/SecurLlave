import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/worker.mjs" with { type: "cf-worker" };

export default defineConfig({
  name: "securllave",
  accountId: "4b51fbf34591c714fa68c7ce62264a92",
  worker: {
    name: "securllave",
    entrypoint,
    compatibilityDate: "2026-12-14",
    compatibilityFlags: ["nodejs_compat"],
    assets: {
      directory: "./dist",
      htmlHandling: "auto-trailing-slash",
      runWorkerFirst: ["/api/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      DB: bindings.d1({
        name: "securllave-db",
        id: "3cdb5282-74cc-40a7-bcd2-1b55a010ee36",
      }),
      UPLOADS: bindings.r2({
        name: "securllave-uploads",
        jurisdiction: "eu",
      }),
    },
    observability: {
      enabled: true,
      logs: {
        enabled: true,
        invocationLogs: true,
        headSamplingRate: 1,
      },
      traces: {
        enabled: true,
        headSamplingRate: 1,
      },
    },
  },
});
