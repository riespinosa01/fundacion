import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export function supabaseConfigurado(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

/**
 * Modo desarrollo: sin Supabase y fuera de producción, el login ofrece entrar
 * como cualquier usuario activo de la base local. Nunca se activa en producción.
 */
export function modoDev(): boolean {
  return !supabaseConfigurado() && process.env.NODE_ENV !== "production";
}

/** Cliente de Supabase para componentes de servidor, acciones y route handlers. */
export async function supabaseServidor() {
  const store = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (lista) => {
        try {
          for (const { name, value, options } of lista) store.set(name, value, options);
        } catch {
          // Desde un componente de servidor no se pueden escribir cookies; el proxy refresca la sesión.
        }
      },
    },
  });
}
