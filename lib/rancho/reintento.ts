/* ===========================================================
   Rancho — ¿hay que volver a correr el agente? (anti respuesta doble)

   Cuando el cliente escribe mientras el bot está respondiendo, el Main Flow
   espera 20 s y vuelve a correr el agente. UChat evalúa esa espera con el
   estado VIEJO del contacto, así que siempre re-corre: si la respuesta que
   ya salió cubría el mensaje nuevo, el cliente recibe lo mismo dos veces
   (4 de 69 chats el 7-8 dic 2026; reproducido en el chat web).

   Este módulo mira el chat REAL (API de UChat) y decide:
   - "si"  → hay algo sin contestar → el flujo corre el agente normal.
   - "no"  → la última respuesta ya cubrió todo → el flujo termina callado.
   Decide un juez con OpenAI si hay clave válida; si no, reglas simples
   (cubiertoPorReglas). Ante cualquier falla leyendo el chat devuelve "si" (peor caso: una respuesta de más,
   nunca un cliente sin respuesta). Audios, fotos y videos → "si" (el juez no
   los puede leer).
   =========================================================== */

export interface MsgChat {
  ts: number; // segundos
  type: string; // "in" cliente, "out" bot/asesor
  msg_type: string; // text | audio | image | wa_template ...
  content?: string | null;
  agent_id?: number | null;
}

export interface Decision {
  responder: "si" | "no";
  motivo: string;
  /** Lo que se le pregunta al juez (solo si hace falta juez). */
  paraJuez?: { cliente: string[]; nuevos: string[]; bot: string[] };
}

/** Segundos antes de la respuesta del bot en que un mensaje del cliente
 *  pudo NO haber sido visto (Input complete 10 s + lo que tarda el modelo). */
export const VENTANA_NO_VISTO = 20;

const esBot = (m: MsgChat) => m.type !== "in" && !m.agent_id && m.msg_type !== "wa_template";
const esCliente = (m: MsgChat) => m.type === "in" && m.msg_type !== "react";

/** Decisión sin IA. Si devuelve `paraJuez`, la última palabra la tiene el juez. */
export function decidirSinJuez(mensajes: MsgChat[]): Decision {
  const m = [...mensajes].filter((x) => esBot(x) || esCliente(x)).sort((a, b) => a.ts - b.ts);
  let iUltBot = -1;
  for (let i = m.length - 1; i >= 0; i--) if (esBot(m[i])) { iUltBot = i; break; }
  if (iUltBot < 0) return { responder: "si", motivo: "el bot no ha respondido nada" };

  const despues = m.slice(iUltBot + 1).filter(esCliente);
  if (despues.length) return { responder: "si", motivo: "hay mensajes del cliente después de la última respuesta" };

  // Bloque de respuestas del bot que quedó al final, y el turno del cliente antes de él.
  let iIniBloque = iUltBot;
  while (iIniBloque > 0 && esBot(m[iIniBloque - 1])) iIniBloque--;
  const bloque = m.slice(iIniBloque, iUltBot + 1);
  let iIniCliente = iIniBloque;
  while (iIniCliente > 0 && esCliente(m[iIniCliente - 1])) iIniCliente--;
  const turno = m.slice(iIniCliente, iIniBloque);
  if (!turno.length) return { responder: "no", motivo: "no hay mensajes del cliente pendientes" };

  const primeraRespuesta = bloque[0].ts;
  const nuevos = turno.filter((x) => x.ts >= primeraRespuesta - VENTANA_NO_VISTO);
  if (!nuevos.length) return { responder: "no", motivo: "la respuesta salió mucho después de los mensajes del cliente" };
  if (nuevos.some((x) => x.msg_type !== "text" || !String(x.content || "").trim())) {
    return { responder: "si", motivo: "llegó un audio, foto o video mientras respondía" };
  }

  const txt = (x: MsgChat) => String(x.content || `[${x.msg_type}]`).replace(/\s+/g, " ").trim().slice(0, 500);
  return {
    responder: "si",
    motivo: "pendiente del juez",
    paraJuez: { cliente: turno.map(txt), nuevos: nuevos.map(txt), bot: bloque.map(txt) },
  };
}

const sinTildes = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
/** Palabras que no dicen nada nuevo (saludo, relleno, "sí", cómo pregunta). */
const RELLENO = new Set(("a al aja ajá aver aber ver qui siera kisiera etapa bien buenas buenos buen dia dias tardes noches hola ola listo ok okey okay vale dale si sii siii no " +
  "gracias grasias bendiciones amen amén y o u e de del la las el los lo le les un una unos unas en con por para pa que q k qué cual cuál cuales " +
  "como cómo cuando donde me te se mi tu su es son esta están estan esta hay tiene tienes tienen tenes tenés maneja manejas manejan " +
  "quiero quisiera quisiero kiero queria quería quieres mas más info informacion información sobre saber favor porfa porfavor amigo amiga hermano " +
  "socio parce mano señor senor don jefe rey leon león mi necesito necesitaba podria podrías puedo puede pueden " +
  "ese eso esa este esto esta ya pues entonces bueno claro tambien también aqui aquí ahi ahí alla allá " +
  "precio precios cuanto cuánto cuanta valor vale valen cuesta cuestan costo plata promo promocion promoción gallo gallos ejemplar ejemplares pollo pollos").split(" "));
const PRECIO_PREG = /\b(precio|cuanto|valor|vale|valen|cuesta|cuestan|costo)\b/;
const PRECIO_RESP = /(millon|\$\s?\d)/; // los ejemplares valen millones; "doscientos mil" es el abono, no el precio
/** Palabras del cliente que la respuesta cubre con otras palabras. */
const SINONIMOS: [RegExp, RegExp][] = [
  [/^(o[pxc]+ion|foto|video|disponib|muestr|mostr|galer)/, /(galeria|foto|telegram|facebook|video|enlace)/],
  [/^(envi|mand|despach|llega)/, /(envio|enviar|despach|bus|transportadora|llega)/],
  [/^(cuent|pag|transfer|nequi|bancol|consign)/, /(cuenta|abono|pago|pagar|nequi|bancolombia|transfer)/],
];

/** Sin IA: ¿la respuesta del bot ya cubre los mensajes nuevos?
 *  Cubierto = cada mensaje nuevo es relleno, o pregunta precio y la respuesta da precio,
 *  y toda palabra con contenido (ciudad, envío, otro ejemplar, objeción) aparece en la respuesta. */
export function cubiertoPorReglas(nuevos: string[], bot: string[]): boolean {
  const resp = sinTildes(bot.join(" "));
  for (const n of nuevos) {
    const t = sinTildes(n);
    if (PRECIO_PREG.test(t) && !PRECIO_RESP.test(resp)) return false;
    const palabras = t.replace(/[^a-z0-9ñ ]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !RELLENO.has(w) && !/^j[aeij]+$/.test(w));
    for (const w of palabras) {
      if (resp.includes(w.slice(0, Math.min(5, w.length)))) continue;
      if (SINONIMOS.some(([pal, r]) => pal.test(w) && r.test(resp))) continue;
      return false;
    }
  }
  return true;
}

export const JUEZ_REINTENTO = `Sos un revisor de un chat de WhatsApp de venta de gallos finos. El cliente escribió varios mensajes seguidos y el bot ya respondió. Algunos mensajes del cliente (marcados NUEVO) llegaron mientras el bot escribía, así que puede que el bot no los haya visto.
Decidí si la respuesta del bot YA atiende lo que piden los mensajes NUEVO.
- Si el mensaje NUEVO pregunta algo que la respuesta ya contesta (por ejemplo pregunta el precio y la respuesta dice el precio), está atendido.
- Saludos, "sí", "ok", "aver", "gracias", "dale", o insistir en lo mismo: atendidos si la respuesta tiene sentido después de ellos.
- Si el mensaje NUEVO trae una pregunta o dato distinto que la respuesta NO menciona (otra ciudad, envío, otro ejemplar, una objeción), NO está atendido.
Respondé SOLO JSON: {"atendido": true|false}`;

export function promptJuez(p: NonNullable<Decision["paraJuez"]>): string {
  const nuevos = new Set(p.nuevos);
  return [
    "Mensajes del cliente:",
    ...p.cliente.map((c) => `- ${nuevos.has(c) ? "[NUEVO] " : ""}${c}`),
    "",
    "Respuesta del bot:",
    ...p.bot.map((b) => `- ${b}`),
  ].join("\n");
}

/** Juez con OpenAI. null = no se pudo decidir (entonces se responde, por las dudas). */
export async function juezAtendido(p: NonNullable<Decision["paraJuez"]>): Promise<boolean | null> {
  const key = process.env.OPENAI_API_KEY || "";
  if (!key) return null;
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 6000);
    const r = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      signal: ctl.signal,
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.REINTENTO_MODELO || "gpt-4o-mini",
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [{ role: "system", content: JUEZ_REINTENTO }, { role: "user", content: promptJuez(p) }],
      }),
    });
    clearTimeout(t);
    if (!r.ok) { console.error("rancho_reintento_openai", r.status, (await r.text()).slice(0, 200)); return null; }
    const j = (await r.json()) as { choices?: { message?: { content?: string } }[] };
    const o = JSON.parse(j.choices?.[0]?.message?.content || "{}") as { atendido?: unknown };
    return typeof o.atendido === "boolean" ? o.atendido : null;
  } catch (e) {
    console.error("rancho_reintento_juez", String(e));
    return null;
  }
}

/** Lee el chat fresco de UChat (cuenta del Rancho). */
export async function leerChatRancho(userNs: string): Promise<MsgChat[] | null> {
  const token = process.env.RANCHO_UCHAT_API_TOKEN || "";
  if (!token) return null;
  try {
    const r = await fetch(
      `https://www.uchat.com.au/api/subscriber/chat-messages?user_ns=${encodeURIComponent(userNs)}&include_bot=1&limit=20`,
      { headers: { Authorization: `Bearer ${token}`, Accept: "application/json", "User-Agent": "Mozilla/5.0 (rancho-reintento)" }, cache: "no-store" },
    );
    if (!r.ok) return null;
    const j = (await r.json()) as { data?: MsgChat[] };
    return Array.isArray(j.data) ? j.data : null;
  } catch {
    return null;
  }
}

export async function decidirReintento(userNs: string): Promise<Decision> {
  const chat = await leerChatRancho(userNs);
  if (!chat) return { responder: "si", motivo: "no se pudo leer el chat" };
  const d = decidirSinJuez(chat);
  if (!d.paraJuez) return d;
  const juez = await juezAtendido(d.paraJuez);
  const atendido = juez ?? cubiertoPorReglas(d.paraJuez.nuevos, d.paraJuez.bot);
  return atendido
    ? { responder: "no", motivo: "la última respuesta ya cubrió el mensaje nuevo" }
    : { responder: "si", motivo: "el mensaje nuevo quedó sin contestar" };
}

/* ===========================================================
   Antes de ENVIAR (9-dic-2026): ¿este texto ya salió hace un momento?
   Segundo caso de dobles: el mensaje del cliente llega en el mismo segundo en que
   el bot responde (antes de que el subflujo pare al agente). Entra directo al
   agente, sin candado, y el agente repite casi lo mismo a los ~14 s
   (Daniel y pangue.ortiz, 8–9 dic). El subflujo "G - Responder Directo" pregunta
   aquí antes de mandar; si ya salió algo casi igual hace poco, no lo manda.
   Ante cualquier falla → "si" (enviar).
   =========================================================== */

/** Segundos hacia atrás en que se busca un mensaje casi igual del bot. */
export const VENTANA_DUPLICADO = 60;
/** Parecido mínimo (palabras en común / palabras del texto más largo). */
export const UMBRAL_DUPLICADO = 0.6;
/** Segundos: un mensaje del cliente hasta 1 s después de la respuesta llegó "a la vez" (carrera). */
export const MARGEN_CARRERA = 1;

const palabrasDe = (s: string) =>
  new Set(sinTildes(s).replace(/[^a-z0-9ñ ]/g, " ").split(/\s+/).filter((w) => w.length > 2));

export function parecido(a: string, b: string): number {
  const A = palabrasDe(a), B = palabrasDe(b);
  if (!A.size || !B.size) return 0;
  let comun = 0;
  for (const w of A) if (B.has(w)) comun++;
  return comun / Math.max(A.size, B.size);
}

export interface DecisionEnvio { enviar: "si" | "no"; motivo: string; parecido?: number }

export function decidirEnvio(texto: string, mensajes: MsgChat[], ahora: number): DecisionEnvio {
  const t = String(texto || "").trim();
  if (palabrasDe(t).size < 4) return { enviar: "si", motivo: "texto corto: se manda" };
  let max = 0;
  for (const m of mensajes) {
    if (!esBot(m) || m.msg_type !== "text" || !m.content) continue;
    if (m.ts < ahora - VENTANA_DUPLICADO) continue;
    // Si el cliente volvió a escribir DESPUÉS de ese mensaje, repetir puede ser la respuesta
    // ("sí firma, ¿qué vale?" otra vez): solo cuenta como doble si llegó en el mismo instante.
    if (mensajes.some((c) => esCliente(c) && c.ts > m.ts + MARGEN_CARRERA)) continue;
    max = Math.max(max, parecido(t, m.content));
  }
  const p = Math.round(max * 100) / 100;
  return max >= UMBRAL_DUPLICADO
    ? { enviar: "no", motivo: "el bot ya mandó algo casi igual hace menos de 60 s", parecido: p }
    : { enviar: "si", motivo: "texto nuevo", parecido: p };
}

export async function decidirEnvioRancho(userNs: string, texto: string): Promise<DecisionEnvio> {
  const chat = await leerChatRancho(userNs);
  if (!chat) return { enviar: "si", motivo: "no se pudo leer el chat" };
  return decidirEnvio(texto, chat, Date.now() / 1000);
}
