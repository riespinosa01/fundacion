import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * Refresca la sesión de Supabase en cada petición y manda al login a quien no
 * tiene sesión. Es solo la primera barrera: cada página y cada acción vuelve a
 * comprobar usuario y permisos (lib/sesion.ts).
 */
// /api/mcp se autentica con la clave del agente (Bearer), no con la sesión.
// /r/<slug>: tablero público de una rifa, sin datos de contacto.
// /f/<token>: ficha médica compartida; el token que vence es la autorización.
const PUBLICAS = ["/login", "/auth/", "/sin-acceso", "/robots.txt", "/api/mcp", "/f/", "/r/"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const publica = PUBLICAS.some((p) => pathname === p || pathname.startsWith(p));

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Sin Supabase (desarrollo local): la sesión es la cookie del modo dev.
  if (!url || !key) {
    if (!publica && !request.cookies.has("panel_dev_usuario")) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (lista, headers) => {
        for (const { name, value } of lista) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of lista) response.cookies.set(name, value, options);
        for (const [k, v] of Object.entries(headers ?? {})) response.headers.set(k, v);
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  if (!data?.claims && !publica) {
    const destino = new URL("/login", request.url);
    if (pathname !== "/") destino.searchParams.set("siguiente", pathname);
    return NextResponse.redirect(destino);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|.*\\.(?:png|jpg|jpeg|svg|webp)$).*)"],
};
