/* Lo llama el subflujo "G - Responder Directo" del Rancho (UChat f276483) ANTES de
   mandar la respuesta del agente. Devuelve {enviar:"si"|"no"}: "no" = el bot ya
   mandó algo casi igual hace menos de 60 s (respuesta doble). Ver lib/rancho/reintento.ts. */
import { decidirEnvioRancho } from "@/lib/rancho/reintento";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** UChat mete el texto tal cual en el JSON: si trae comillas o saltos de línea el JSON se rompe. */
function leerCuerpo(raw: string): { user_ns: string; texto: string } {
  try {
    const b = JSON.parse(raw) as { user_ns?: unknown; texto?: unknown };
    return { user_ns: String(b.user_ns || "").trim(), texto: String(b.texto || "") };
  } catch {
    const ns = raw.match(/f276483u\d+/)?.[0] || "";
    const texto = raw.match(/"texto"\s*:\s*"([\s\S]*)"\s*}\s*$/)?.[1] || "";
    return { user_ns: ns, texto };
  }
}

export async function POST(req: Request) {
  const clave = process.env.RANCHO_REINTENTO_KEY || "";
  if (!clave || req.headers.get("x-reintento-key") !== clave) {
    return Response.json({ enviar: "si", motivo: "no autorizado" }, { status: 401 });
  }
  const { user_ns, texto } = leerCuerpo(await req.text());
  if (!/^f276483u\d+$/.test(user_ns)) return Response.json({ enviar: "si", motivo: "user_ns inválido" });
  const d = await decidirEnvioRancho(user_ns, texto);
  console.log("rancho_duplicado", user_ns, d.enviar, d.parecido ?? "", d.motivo);
  return Response.json(d);
}
