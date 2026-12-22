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
  experimental: {
    // Por defecto es 1 MB. Vercel corta en 4,5 MB; el límite por foto está en src/lib/fotos.ts.
    serverActions: { bodySizeLimit: "4.4mb" },
  },
  // Los guiones estuvieron en /guiones: los enlaces ya enviados siguen sirviendo.
  async redirects() {
    return [
      { source: "/guiones", destination: "/contenido", permanent: false },
      { source: "/guiones/aprendizajes", destination: "/contenido/aprendizajes", permanent: false },
      { source: "/guiones/:id", destination: "/contenido/guiones/:id", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // El panel nunca se indexa ni se incrusta en otro sitio.
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
