import { diasHasta, fecha } from "@/lib/formato";
import { Badge } from "./ui";

/** Distintivo para la fecha de un refuerzo: vencido, pronto o lejano. */
export function EstadoRefuerzo({ proximaFecha }: { proximaFecha: string }) {
  const d = diasHasta(proximaFecha);
  if (d < 0) return <Badge tono="peligro">Vencido hace {-d} {d === -1 ? "día" : "días"}</Badge>;
  if (d === 0) return <Badge tono="peligro">Vence hoy</Badge>;
  if (d <= 14) return <Badge tono="alerta">En {d} {d === 1 ? "día" : "días"}</Badge>;
  return <Badge tono="apagado">{fecha(proximaFecha)}</Badge>;
}
