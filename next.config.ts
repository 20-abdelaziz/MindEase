import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const config: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  distDir: process.env.NEXT_DIST_DIR || ".next",
  serverExternalPackages: ["@huggingface/transformers", "@node-rs/argon2", "onnxruntime-node", "sharp"],
  // The import scripts and local data never belong in the traced server output.
  outputFileTracingExcludes: { "/*": [".data/**", ".cache/**"] },
};

export default createNextIntlPlugin("./src/i18n/request.ts")(config);
