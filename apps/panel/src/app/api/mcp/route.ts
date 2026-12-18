import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { actorDesdeClave } from "@/lib/agentes";
import { ErrorDominio, type Actor } from "@/lib/dominio/base";
import { herramientasPara } from "@/lib/mcp/herramientas";

/**
 * Servidor MCP del panel (Streamable HTTP, sin sesión): un agente de IA se
 * conecta con `Authorization: Bearer fnd_…` y actúa como su usuario, con sus
 * roles, sus permisos y su nombre en la auditoría.
 */
export const dynamic = "force-dynamic";

const INSTRUCCIONES = `Back office de una fundación de rescate animal en Quito, Ecuador.
Llama primero a contexto_fundacion: trae tus permisos, la fecha, los estados válidos, las transiciones de adopción y las definiciones financieras.
Todo lo que escribas queda en la auditoría con tu nombre. Dinero: lees centavos, escribes "monto" en dólares.
Si una herramienta responde con error, el mensaje explica qué falta; corrígelo en vez de reintentar igual.`;

function servidor(actor: Actor) {
  const mcp = new McpServer({ name: "fundacion-panel", version: "1.0.0" }, { instructions: INSTRUCCIONES });
  for (const h of herramientasPara(actor)) {
    mcp.registerTool(
      h.nombre,
      {
        title: h.titulo,
        description: h.descripcion,
        inputSchema: h.entrada as never,
        annotations: { readOnlyHint: h.lectura, destructiveHint: false, idempotentHint: h.lectura, openWorldHint: false },
      },
      (async (args: Record<string, unknown> | undefined) => {
        try {
          const valor = await h.ejecutar(actor, args ?? {});
          const estructurado = valor !== null && typeof valor === "object" && !Array.isArray(valor) ? (valor as Record<string, unknown>) : { resultado: valor };
          return { content: [{ type: "text", text: JSON.stringify(valor) }], structuredContent: estructurado };
        } catch (e) {
          if (e instanceof ErrorDominio) return { isError: true, content: [{ type: "text", text: e.message }] };
          console.error(`[mcp] ${h.nombre}`, e);
          return { isError: true, content: [{ type: "text", text: "Error interno. Avísale al equipo." }] };
        }
      }) as never,
    );
  }
  return mcp;
}

async function manejar(req: Request) {
  const actor = await actorDesdeClave(req.headers.get("authorization"));
  if (!actor) {
    return Response.json(
      { jsonrpc: "2.0", error: { code: -32001, message: "Falta una clave válida: Authorization: Bearer fnd_…" }, id: null },
      { status: 401, headers: { "WWW-Authenticate": 'Bearer realm="fundacion-panel"' } },
    );
  }
  const transporte = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await servidor(actor).connect(transporte);
  return transporte.handleRequest(req);
}

export const POST = manejar;
export const GET = manejar;
export const DELETE = manejar;
