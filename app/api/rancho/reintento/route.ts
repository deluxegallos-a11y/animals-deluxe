/* Lo llama el Main Flow del Rancho (UChat f276483) después de esperar 20 s
   cuando el cliente escribió mientras el bot respondía.
   Devuelve {responder:"si"|"no"}: "no" = la respuesta que ya salió cubrió todo
   (el flujo termina sin volver a correr el agente). Ver lib/rancho/reintento.ts. */
import { decidirReintento } from "@/lib/rancho/reintento";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const clave = process.env.RANCHO_REINTENTO_KEY || "";
  if (!clave || req.headers.get("x-reintento-key") !== clave) {
    return Response.json({ responder: "si", motivo: "no autorizado" }, { status: 401 });
  }
  let userNs = "";
  try {
    const b = (await req.json()) as { user_ns?: unknown };
    userNs = String(b.user_ns || "").trim();
  } catch {
    /* cuerpo vacío */
  }
  if (!/^f276483u\d+$/.test(userNs)) return Response.json({ responder: "si", motivo: "user_ns inválido" });
  const d = await decidirReintento(userNs);
  console.log("rancho_reintento", userNs, d.responder, d.motivo);
  return Response.json({ responder: d.responder, motivo: d.motivo });
}
