import "server-only";
import { schema, type DbOTx } from "./db";

/** Deja constancia de un cambio hecho desde el panel. Llamar dentro de la misma transacción. */
export async function auditar(
  tx: DbOTx,
  usuarioId: string,
  accion: string,
  tabla: string,
  filaId: string | null,
  antes?: unknown,
  despues?: unknown,
) {
  await tx.insert(schema.auditoria).values({
    usuarioId,
    accion,
    tabla,
    filaId,
    antes: antes ?? null,
    despues: despues ?? null,
  });
}
