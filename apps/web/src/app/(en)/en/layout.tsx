import "../../globals.css";
import type { Viewport } from "next";
import { ShellEn } from "@/components/shells";

export const viewport: Viewport = { themeColor: "#fbf7f2", width: "device-width", initialScale: 1 };

export default function LayoutEn({ children }: { children: React.ReactNode }) {
  return <ShellEn>{children}</ShellEn>;
}
