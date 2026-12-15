/**
 * Fuentes del sitio. Para cambiarlas, reemplaza los imports por otras de next/font/google
 * y deja las mismas variables (--font-display, --font-body).
 */
import { Fraunces, Inter } from "next/font/google";

export const fontDisplay = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

export const fontBody = Inter({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});
