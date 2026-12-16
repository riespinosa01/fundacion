import "../../globals.css";
import type { Viewport } from "next";
import { colorTema, paleta } from "@/styles/paleta";
import { ShellEn } from "@/components/shells";

export const viewport: Viewport = { themeColor: colorTema[paleta].fondo, width: "device-width", initialScale: 1 };

export default function LayoutEn({ children }: { children: React.ReactNode }) {
  return <ShellEn>{children}</ShellEn>;
}
