import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";
import {
  securityHeaders,
  serverActionOrigins,
  shareImageRobotsHeaders,
} from "./src/server/security-headers";

/**
 * Content-Security-Policy is set per request by clerkMiddleware in src/proxy.ts,
 * because strict mode needs a fresh nonce. The headers below are request-independent.
 * Server Actions accept only the production hostnames. Next already allows
 * the dev server's own origin, so it is not listed here.
 */
const nextConfig: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["@huggingface/transformers", "onnxruntime-node"],
  outputFileTracingIncludes: {
    "/admin/**": [
      ".translation-model/**/*",
      // Transformers loads ONNX via createRequire, which Next's trace misses.
      "node_modules/onnxruntime-node/package.json",
      "node_modules/onnxruntime-node/dist/*.js",
      "node_modules/onnxruntime-node/bin/napi-v6/linux/x64/*",
      "node_modules/onnxruntime-common/dist/cjs/*.{js,json}",
    ],
  },
  outputFileTracingExcludes: {
    "/*": [
      "node_modules/onnxruntime-node/bin/napi-v6/{win32,darwin}/**/*",
      "node_modules/onnxruntime-node/bin/napi-v6/linux/arm64/**/*",
      "node_modules/onnxruntime-node/bin/napi-v6/linux/x64/libonnxruntime_providers_*.so",
      "node_modules/onnxruntime-web/dist/*.wasm",
    ],
  },
  reactStrictMode: true,
  agentRules: false,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  experimental: {
    serverActions: {
      allowedOrigins: [...serverActionOrigins],
    },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders(process.env) },
      ...shareImageRobotsHeaders,
    ];
  },
};

export default withSentryConfig(nextConfig, {
  org: "rg-naturals",
  project: "ram-ganga-agro",
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  // Keep runtime instrumentation even when this build cannot upload a release.
  useRunAfterProductionCompileHook: Boolean(process.env.SENTRY_AUTH_TOKEN),
  sourcemaps: {
    disable: !process.env.SENTRY_AUTH_TOKEN,
  },
  webpack: {
    treeshake: {
      removeDebugLogging: true,
    },
  },
});
