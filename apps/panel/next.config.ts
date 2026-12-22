import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // El esquema vive en packages/db como TypeScript sin compilar.
  transpilePackages: ["@fundacion/db"],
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
