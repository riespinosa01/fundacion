import type { NextConfig } from "next";

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL) : undefined;

const nextConfig: NextConfig = {
  // El esquema vive en packages/db como TypeScript sin compilar.
  transpilePackages: ["@fundacion/db"],
  images: {
    remotePatterns: supabase
      ? [{ protocol: supabase.protocol === "http:" ? "http" : "https", hostname: supabase.hostname, port: supabase.port, pathname: "/storage/v1/object/public/**" }]
      : [],
    // Solo para `npm run storage:local`: Next no optimiza imágenes de esta misma computadora si no se le pide.
    dangerouslyAllowLocalIP: process.env.NODE_ENV === "development" && supabase?.hostname === "127.0.0.1",
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Payphone valida el dominio por Referer durante el 3DS (ver BILLING.md de deley, §15).
          { key: "Referrer-Policy", value: "origin-when-cross-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
