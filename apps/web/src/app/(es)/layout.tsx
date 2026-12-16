import "../globals.css";
import type { Viewport } from "next";
import { colorTema, paleta } from "@/styles/paleta";
import { ShellEs } from "@/components/shells";

export const viewport: Viewport = { themeColor: colorTema[paleta].fondo, width: "device-width", initialScale: 1 };

export default function LayoutEs({ children }: { children: React.ReactNode }) {
  return <ShellEs>{children}</ShellEs>;
}
