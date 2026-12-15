import "../globals.css";
import type { Viewport } from "next";
import { ShellEs } from "@/components/shells";

export const viewport: Viewport = { themeColor: "#fbf7f2", width: "device-width", initialScale: 1 };

export default function LayoutEs({ children }: { children: React.ReactNode }) {
  return <ShellEs>{children}</ShellEs>;
}
