/* Bot RANCHO DE LAS ESTRELLAS: la verdad del dueño y las reglas que van a los bot fields.
   Cada test es un error real de los chats del 25-26 nov 2026. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { catalogoCod, reglasCod, leerVerdad, enPalabras } from "@/lib/rancho/botfields";
import { parametrosPlantilla, JUEZ_RANCHO, type Reporte } from "@/lib/reporte/diario";

const v = leerVerdad();
const cat = catalogoCod();
const reglas = reglasCod();

test("precios del dueño: crestón 1M, listo 2M, padrón 3M, gallina 3M, promo en cuido 1,5M (normal 2M, lote 30)", () => {
  const p = Object.fromEntries(v.ejemplares.map((e) => [e.id, e.precio]));
  assert.deepEqual(p, { creston: 1_000_000, listo: 2_000_000, padron: 3_000_000, gallina: 3_000_000 });
  assert.equal(v.promo.precio, 1_500_000);
  assert.equal(v.promo.precio_normal, 2_000_000);
  assert.equal(v.promo.lote, 30);
  assert.match(cat, /Crestón 6 meses: un millón \(\$1\.000\.000\)/);
  assert.match(cat, /millón y medio \(\$1\.500\.000\)/);
});

test("precios en palabras para el audio", () => {
  assert.equal(enPalabras(1_000_000), "un millón");
  assert.equal(enPalabras(1_500_000), "millón y medio");
  assert.equal(enPalabras(200_000), "doscientos mil");
});

test("combos AGOTADOS (dueño 4-dic): el bot no ve precios de combos y ofrece la promo en cuido o un grande", () => {
  assert.equal(v.combos_2_meses.disponibles, false);
  const combos = cat.split("\n\n").find((b) => b.startsWith("COMBOS"))!;
  assert.match(combos, /AGOTADOS/);
  assert.match(combos, /promo de diciembre en cuido/);
  assert.match(combos, /no hay fecha de nuevos combos/);
  assert.match(combos, /consultar_compra/); // quien ya pagó su combo
  // ningún precio de combo ni plan separe llega al bot (si los ve, los cotiza)
  for (const p of ["$180.000", "$400.000", "$500.000", "$700.000", "$800.000", "$900.000", "$1.800.000"])
    assert.ok(!cat.includes(p), p);
  assert.doesNotMatch(cat, /YA SALIERON|Plan separe:|Líneas de los combos|mitad y la otra mitad/);
  assert.doesNotMatch(reglas, /YA SALIERON|1 macho \+ 2 hembras|mitad y la otra mitad/);
  assert.match(reglas, /17\. COMBOS AGOTADOS/);
  assert.equal(enPalabras(1_800_000), "un millón ochocientos");
});

test("no repetir (dueño 4-dic): cuentas sin repetir precio y proceso, gracias sin bucle", () => {
  assert.match(reglas, /22\. NO REPITAS/);
  assert.match(reglas, /si el precio y el abono ya estan en el chat, NO los vuelvas a decir/);
  assert.match(reglas, /Amen mi leon, bendiciones/);
});

test("envío internacional: solo las cifras del dueño (Angel Portugal: inventó '500 a 700 dólares' a Perú)", () => {
  assert.match(cat, /Ecuador: 50 dólares por cada ejemplar/);
  assert.match(cat, /Perú: 150 dólares por cada ejemplar/);
  assert.match(cat, /Venezuela: 70 dólares por cada ejemplar/);
  assert.match(cat, /Panamá: .*6889-5322/);
  assert.doesNotMatch(cat, /\b(500|700)\s*(a\s*\d+\s*)?d[óo]lares/);
  assert.match(cat, /Western Union/);
  assert.match(cat, /Otros países: .*escalar_humano, sin dar cifra/);
  assert.match(reglas, /Peru ciento cincuenta dolares/);
});

test("reglas de los errores reales: una respuesta, cuentas con precio+proceso, seguir tras cuentas, fotos sin repetir", () => {
  assert.match(reglas, /UNA respuesta por turno/);
  assert.match(reglas, /CUENTAS: solo cuando el cliente ya sabe el precio/);
  assert.match(reglas, /Despues de las cuentas seguis atendiendo/);
  assert.match(reglas, /Zelle/);
  assert.match(reglas, /Telegram una vez/);
  assert.match(reglas, /Si pregunta por gallinas, hablas de gallinas/);
});

test("bot fields bajo el tope de UChat y todas las líneas en el catálogo", () => {
  assert.ok(cat.length < 19500 && reglas.length < 19500);
  assert.equal(v.lineas.length, 37);
  for (const l of ["Tony Montana", "Angel Martinez", "Fundador", "Hacienda Gissel"]) assert.ok(cat.includes(l), l);
});

test("reporte: el Rancho sale con su nombre y su juez no castiga el abono para ver la galería", () => {
  const r: Reporte = { tenant: "rancho-estrellas", dia: "2026-11-26", chats: 111, pedidos: 15, ventas_cop: 0, conversion: 15 / 111, chats_revisados: 0, chats_con_error: 0, errores: {}, motivos: {}, ejemplos_error: [], pedidos_no_creados: 0, generado_at: "" };
  assert.match(parametrosPlantilla(r, null)[0], /^RANCHO DE LAS ESTRELLAS \(pedidos = cuentas enviadas\) · /);
  assert.match(JUEZ_RANCHO, /abono desde doscientos mil para ver la galería/);
  assert.match(JUEZ_RANCHO, /fotos_mal_o_telegram_repetido/);
});

test("errores 1-dic: línea fuera de lista, Telegram no mandado, cierre prohibido, gallo grande", () => {
  assert.match(reglas, /Esa linea no la manejo/);
  assert.match(reglas, /pureza/);
  const cat = catalogoCod();
  assert.match(cat.slice(cat.indexOf("LÍNEAS QUE MANEJAMOS")), /Tito Diaz/);
  assert.match(reglas, /SOLO si el enlace t\.me ya esta en este chat/);
  assert.match(reglas, /nunca termines con "¿Te ayudo con algo mas\?"/);
  assert.match(reglas, /NO pollitos de 2 meses/);
});

test("Panamá: TODOS reciben el número de la sede, nunca la encargada (José Luis +507, 3-dic)", () => {
  assert.match(cat, /Panamá: .*\+507 6889-5322.*nunca a la encargada/);
  assert.match(reglas, /20\. PANAMA/);
  assert.match(reglas, /\+507 6889-5322/);
  assert.match(reglas, /nunca escalar_humano ni enviar_cuentas/);
  assert.doesNotMatch(reglas, /CLIENTE DE OTRO PAIS \(Peru, Ecuador, Venezuela, Panama/);
});

test("mensaje del anuncio + 'Hola' = una sola consulta (6 dobles el 2-dic)", () => {
  assert.match(reglas, /21\. SALUDO DESPUES DEL MENSAJE DEL ANUNCIO/);
});

/* ── Respuesta doble (8-dic-2026): el cliente escribe mientras el bot responde ── */
import { decidirSinJuez, promptJuez, decidirEnvio, type MsgChat } from "@/lib/rancho/reintento";
const C = (ts: number, content: string, msg_type = "text"): MsgChat => ({ ts, type: "in", msg_type, content });
const B = (ts: number, content: string, msg_type = "text"): MsgChat => ({ ts, type: "out", msg_type, content, agent_id: 0 });

test("doble: mensaje que llegó mientras respondía va al juez marcado [NUEVO] (caso Uriel)", () => {
  const d = decidirSinJuez([
    C(1000, "¡Hola! Quiero más información sobre la promo de los ejemplares en etapa de cuido"),
    C(1013, "A q precio"),
    B(1016, "Mi león, en diciembre tengo ejemplares en cuido a millón y medio, normalmente valen dos. ¿Te cuento cómo apartás uno?"),
  ]);
  assert.ok(d.paraJuez);
  assert.deepEqual(d.paraJuez!.nuevos, ["¡Hola! Quiero más información sobre la promo de los ejemplares en etapa de cuido", "A q precio"]);
  assert.match(promptJuez(d.paraJuez!), /\[NUEVO\] A q precio/);
});

test("doble: si el cliente escribió DESPUÉS de la última respuesta, se responde sin juez", () => {
  const d = decidirSinJuez([C(1000, "precio?"), B(1012, "millón y medio"), C(1040, "y a cali?")]);
  assert.equal(d.responder, "si");
  assert.equal(d.paraJuez, undefined);
});

test("doble: audio o foto mientras respondía → se responde (el juez no oye audios) — caso Pedro", () => {
  const d = decidirSinJuez([B(900, "¿Querés el enlace del Facebook?"), C(1000, "Si"), C(1013, "", "audio"), B(1019, "De una mi león, te paso el Facebook")]);
  assert.equal(d.responder, "si");
  assert.equal(d.paraJuez, undefined);
});

test("doble: candado pegado sin nada pendiente → no vuelve a responder", () => {
  const d = decidirSinJuez([C(1000, "gracias"), B(1100, "Amén mi león, bendiciones.")]);
  assert.equal(d.responder, "no");
});

test("doble: plantillas de aviso a la encargada y reacciones no cuentan como respuesta ni como mensaje", () => {
  const d = decidirSinJuez([C(1000, "ya pagué"), B(1010, "notif_escalamiento", "wa_template"), { ts: 1011, type: "in", msg_type: "react", content: "👍" }]);
  assert.equal(d.responder, "si");
  assert.match(d.motivo, /no ha respondido/);
});

/* ── Doble por carrera (9-dic-2026): el cliente escribe en el mismo segundo en que el bot responde ── */
const bot = (ts: number, content: string, extra: Partial<MsgChat> = {}): MsgChat => ({ ts, type: "out", msg_type: "text", content, ...extra });
const cli = (ts: number, content: string, msg_type = "text"): MsgChat => ({ ts, type: "in", msg_type, content });
const ENVIO = "Así es mi león, el envío va aparte. Ciudades principales son cincuenta a ochenta mil, con trasbordo puede ser hasta ciento cincuenta. ¿En qué ciudad estás?";

test("doble antes de enviar: casi el mismo texto 14 s después no sale (caso pangue.ortiz)", () => {
  const chat = [cli(1000, "Ese precio es sin envío ?!"), bot(1014, ENVIO), cli(1014, "Y se puede hacer envío para alban cundinamarca??")];
  const d = decidirEnvio("Así es mi león, el envío va aparte. Ciudades principales son cincuenta a ochenta mil, con trasbordo hasta ciento cincuenta. ¿En qué ciudad estás?", chat, 1028);
  assert.equal(d.enviar, "no");
});

test("doble antes de enviar: una respuesta distinta sí sale", () => {
  const chat = [bot(1014, ENVIO), cli(1014, "Y para Albán?")];
  assert.equal(decidirEnvio("Mi león, para Albán puede salirte entre cien y ciento cincuenta mil el envío, depende del trasbordo.", chat, 1028).enviar, "si");
});

test("doble antes de enviar: lo mismo hace más de 60 s sí sale; textos cortos y mensajes del asesor no cuentan", () => {
  assert.equal(decidirEnvio(ENVIO, [bot(900, ENVIO)], 1000).enviar, "si");
  assert.equal(decidirEnvio("Amén mi león, bendiciones.", [bot(990, "Amén mi león, bendiciones.")], 1000).enviar, "si");
  assert.equal(decidirEnvio(ENVIO, [bot(990, ENVIO, { agent_id: 7 })], 1000).enviar, "si");
});

test("doble antes de enviar: si el cliente volvió a preguntar después, la respuesta sale aunque se parezca (9-dic)", () => {
  const PRECIO = "Mi león, el crestón vale un millón, envío a Pasto te sale entre cien y ciento cincuenta mil. ¿Te paso las cuentas?";
  const chat = [bot(1000, PRECIO), cli(1037, "si firma q vale")];
  assert.equal(decidirEnvio("Mi león, el crestón vale un millón, envío aparte a Pasto entre cien y ciento cincuenta mil. ¿Te paso las cuentas?", chat, 1050).enviar, "si");
});
