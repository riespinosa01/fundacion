import type { MetadataRoute } from "next";
import { site } from "@/content/site";
import { colorTema, paleta } from "@/styles/paleta";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: site.nombre,
    short_name: site.nombreCorto,
    start_url: "/",
    display: "standalone",
    background_color: colorTema[paleta].fondo,
    theme_color: colorTema[paleta].primario,
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
