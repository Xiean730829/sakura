import { defineConfig } from "vite";

const runtime = (globalThis as typeof globalThis & {
  process?: { env?: Record<string, string | undefined> };
}).process;

export default defineConfig({
  base: runtime?.env?.GITHUB_ACTIONS === "true" ? "/sakura/" : "/",
  build: {
    target: "es2022",
    sourcemap: true
  },
  server: {
    host: "0.0.0.0"
  }
});