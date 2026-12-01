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

test("combos navideños: la tabla del flyer del dueño (29-nov), plan separe y pluma que no se escoge", () => {
  assert.equal(v.combos_2_meses.dar_precio, true);
  const combos = cat.split("\n\n").find((b) => b.startsWith("COMBOS"))!;
  for (const [c, p] of [["1 macho", "$200.000"], ["1 hembra", "$180.000"], ["1 macho + 1 hembra", "$400.000"],
    ["1 macho + 2 hembras", "$500.000"], ["2 machos + 3 hembras", "$700.000"], ["1 macho + 5 hembras", "$800.000"],
    ["5 machos", "$900.000"], ["5 machos + 5 hembras", "$1.500.000"], ["10 machos", "$1.800.000"]])
    assert.ok(combos.includes(`• ${c}: `) && combos.includes(p), `${c} ${p}`);
  assert.match(combos, /mitad y la otra mitad máximo en un mes/);
  assert.match(combos, /pluma \(color\) no se deja escoger/);
  assert.match(combos, /SÍ puede llevar VARIAS líneas/);
  assert.match(combos, /50 machos y 50 hembras/);
  assert.match(combos, /YA SALIERON/);
  assert.match(combos, /a partir del 8 de diciembre/); // 30-nov: la encargada dijo despacho desde el 8; el bot la contradijo con "envío inmediato"
  assert.doesNotMatch(combos.replace(/nunca digas envío inmediato/, ""), /envío inmediato/);
  assert.doesNotMatch(combos.replace(/NUNCA digas que están agotados/, ""), /agotados/);
  assert.equal(enPalabras(180_000), "ciento ochenta mil");
  assert.equal(enPalabras(1_800_000), "un millón ochocientos");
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
  assert.match(reglas, /Esa linea no la tengo en los combos/);
  assert.match(reglas, /pureza/);
  // Tito Díaz es línea de ejemplares grandes, pero NO de combos
  const cat = catalogoCod();
  const combos = cat.slice(cat.indexOf("Líneas de los combos"), cat.indexOf("CÓMO SE COMPRA"));
  assert.doesNotMatch(combos, /Tito/i);
  assert.match(cat.slice(cat.indexOf("LÍNEAS QUE MANEJAMOS")), /Tito Diaz/);
  assert.match(reglas, /SOLO si el enlace t\.me ya esta en este chat/);
  assert.match(reglas, /nunca termines con "¿Te ayudo con algo mas\?"/);
  assert.match(reglas, /NO pollitos de 2 meses/);
});
