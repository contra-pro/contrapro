import type { NextConfig } from "next";
import { validatePublicConfig } from "./src/auth/config";

// Reject a misconfigured private key before it could be inlined into a browser bundle.
if (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
  validatePublicConfig(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
}

const nextConfig: NextConfig = {
  // Owner-only Email OTP review: keep the browser CSP intact instead of allowing unsafe-eval.
  // Next 16.4.6 already sets devtool=false and adds this eval wrapper as a plugin.
  // No hook is installed in production or in other development sessions.
  ...(process.env.NODE_ENV === "development" && process.env.CONTRATPRO_PLATFORM_EMAIL_REVIEW === "1" ? {
    webpack: ((config, { dev, isServer }) => {
      if (dev && !isServer) config.plugins = config.plugins?.filter((plugin: { constructor?: { name?: string } } | null | undefined) => plugin?.constructor?.name !== "EvalSourceMapDevToolPlugin");
      return config;
    }) satisfies NonNullable<NextConfig["webpack"]>,
  } : {}),
  ...(process.env.A6_AUTH_POLISH_VERIFY === "1" ? {distDir: ".next-auth-polish",typescript:{tsconfigPath:"tsconfig.auth-review.json"}} : {}),
  ...(process.env.NODE_ENV === "production" && process.env.CONTRATPRO_SRS_DEV_BUILD === "1" ? { distDir: ".next-srs-dev" } : {}),
  ...(process.env.NODE_ENV === "production" && process.env.CONTRATPRO_SRS_DEV_BUILD === "recovery" ? { distDir: ".next-srs-recovery-dev" } : {}),
  ...(process.env.NODE_ENV === "production" && ["team-roles", "e3-feedback", "e3-lists", "e3-concurrency", "e4"].includes(process.env.CONTRATPRO_SRS_DEV_BUILD ?? "") ? {
    distDir: `.next-srs-${process.env.CONTRATPRO_SRS_DEV_BUILD}-dev`,
    experimental: { cpus: 1, webpackMemoryOptimizations: true },
  } : {}),
  // Local offline review uses Next's regular production server; deployments retain standalone output.
  ...(process.env.A6_ISOLATED_REVIEW === "1" ? {} : { output: "standalone" as const }),
  poweredByHeader: false,
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "Cache-Control", value: "private, no-store, max-age=0, must-revalidate" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
      ],
    }, ...["fr","ar"].flatMap(locale=>["sign","contract","auth/security"].map(area=>({source:`/${locale}/${area}/:path*`,headers:[
      {key:"Content-Security-Policy",value:"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data: blob:; frame-src blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"},
      {key:"Referrer-Policy",value:"no-referrer"},
      {key:"X-Robots-Tag",value:"noindex, nofollow, noarchive"},
    ]}))), ...["fr", "ar"].flatMap(locale => ["sign-in", "sign-up", "forgot-password", "reset-password"].map(page => ({
      // Later matching headers override the global policy for these documents only.
      // Native POST must retain Origin; the auth handler still rejects null/missing origins.
      source: `/${locale}/${page}`,
      headers: [{ key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }],
    })))];
  },
};

export default nextConfig;
