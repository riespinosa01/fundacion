import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { ROL_INFO, esRol } from "@/lib/permisos";
import { usuarioActual } from "@/lib/sesion";
import { modoDev, supabaseConfigurado } from "@/lib/supabase";
import { BotonEnviar } from "@/components/formulario";
import { entrarDev } from "./acciones";
import { LoginEmail } from "./login-email";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await usuarioActual()) redirect("/");
  const { error } = await searchParams;

  return (
    <main className="grid min-h-dvh place-items-center px-5 py-10">
      <div className="w-full max-w-sm">
        <p className="text-sm font-semibold uppercase tracking-wider text-primary">Panel interno</p>
        <h1 className="mt-1 font-display text-3xl font-semibold">Entrar</h1>
        <div className="mt-6 rounded-xl border border-border bg-surface p-5">
          {error === "enlace" && (
            <p role="alert" className="mb-4 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
              El enlace no es válido o ya venció. Pide otro.
            </p>
          )}
          {modoDev() ? <EntrarDev /> : supabaseConfigurado() ? <LoginEmail /> : <SinConfigurar />}
        </div>
      </div>
    </main>
  );
}

async function EntrarDev() {
  const usuarios = await db()
    .select()
    .from(schema.usuarios)
    .where(and(eq(schema.usuarios.activo, true), eq(schema.usuarios.tipo, "humano")))
    .orderBy(asc(schema.usuarios.nombre));

  return (
    <div className="space-y-3">
      <p className="rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn">
        Modo desarrollo: Supabase no está configurado. Elige con qué usuario entrar.
      </p>
      {usuarios.length === 0 && (
        <p className="text-sm text-muted">
          No hay usuarios. Carga los datos de prueba: <code>supabase/seed.sql</code>.
        </p>
      )}
      {usuarios.map((u) => (
        <form key={u.id} action={entrarDev} className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
          <input type="hidden" name="usuarioId" value={u.id} />
          <div className="min-w-0">
            <p className="truncate font-medium">{u.nombre}</p>
            <p className="truncate text-xs text-muted">
              {u.roles.filter(esRol).map((r) => ROL_INFO[r].etiqueta).join(", ") || "Sin roles"}
            </p>
          </div>
          <BotonEnviar variante="secundario">Entrar</BotonEnviar>
        </form>
      ))}
    </div>
  );
}

function SinConfigurar() {
  return (
    <p className="text-sm text-danger">
      Falta configurar Supabase Auth (NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY).
    </p>
  );
}
