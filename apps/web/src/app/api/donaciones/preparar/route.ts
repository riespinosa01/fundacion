import { NextResponse } from "next/server";
import { donacionSchema, prepararDonacion } from "@/lib/donaciones";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = donacionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "datos_invalidos", detalle: parsed.error.issues }, { status: 400 });
  }
  if (parsed.data.website) return NextResponse.json({ tipo: "transferencia" }); // bot
  try {
    const origen = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || new URL(req.url).origin;
    const resultado = await prepararDonacion(parsed.data, origen);
    return NextResponse.json(resultado);
  } catch (err) {
    console.error("[donaciones/preparar]", err);
    return NextResponse.json({ error: "no_disponible" }, { status: 503 });
  }
}
