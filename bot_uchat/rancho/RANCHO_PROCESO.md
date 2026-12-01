# Bot Rancho de las Estrellas (venta de gallos, voz de Victor)

Cuenta UChat "Compralo con pipe" (team 279231) · flujo **f276483** · agente `Victor` (id 136937, gpt-4.1).
Respuestas en audio (ElevenLabs). Venta: abono desde $200.000 → galería → saldo → envío en bus.
Respaldo del prompt original: `respaldo_2026-11-26/prompt_completo.txt` (y en localStorage del navegador:
`respaldo_rancho_agente_2026-11-26`, `respaldo_rancho_main_2026-11-26`, `respaldo_rancho_fn_*`).

## Dónde está cada cosa (organizado 27-nov-2026)

| Qué | Archivo (fuente) | Dónde vive en UChat |
|---|---|---|
| Precios, promo, combos, envíos, pagos, líneas, Telegram, Facebook | `data/verdad-dueno-rancho.json` → `lib/rancho/botfields.ts` | bot field `catalogo_cod` (chip arriba de Information) |
| Reglas duras (cada una = error real) | `bot_uchat/09_REGLAS_DURAS_RANCHO.md` | bot field `reglas_cod` |
| Quién es Victor y cómo habla | `prompt/1_persona.txt` | Agente Victor → Persona & Role |
| Qué hace en cada caso (function a usar, guiones, promo, combos, galería, envíos, pagos, escalar) | `prompt/2_skills.txt` | Agente → Skills |
| Conciencia, casos especiales, clientes en espera | `prompt/3_information.txt` | Agente → Product & Service Information (debajo de los 2 chips) |
| Lo que nunca hace | `prompt/4_constraints.txt` | Agente → Constraints |
| Function prompts corregidos | `prompt/5_fn_enviar_cuentas.txt`, `prompt/5_fn_responder.txt` | AI Functions → enviar_cuentas / responder |
| Respaldo del agente antes de reorganizar | `respaldo_2026-11-27/` (fuera de git) | — |

Reglas de la organización: **los precios viven solo en `catalogo_cod`** (el prompt no repite tablas);
el prompt nunca dice números de cuenta ni titular (los manda el subflujo C); teléfonos siempre en dígitos.
Subir catálogo/reglas: `npx tsx scripts/gen-botfields-rancho.ts --subir`. El prompt se pega en UChat y se
verifica **recargando la página** (un guardado sin recargar puede mostrar cambios que no quedaron).

### Pruebas sin avisar a la encargada
Los subflujos **B - Enviar Telegram**, **C - Enviar Cuentas** y **D - Escalar Humano** tienen una condición antes
del aviso de WhatsApp: si el contacto tiene la etiqueta `prueba_bot`, salta al STOP sin avisar.
Chat de prueba: UChat → WebChat Widget → burbuja verde (contacto `f276483u1078026747`, ya con `prueba_bot` y
excluido del reporte diario). Antes de repetir pruebas, quitarle `ya_escalado`, `esperando_pantallazo`, `en_telegram`.

### Pruebas del 27-nov (chat web, mismo flujo que WhatsApp)
Saludo una vez · ráfaga de 2 mensajes = 1 respuesta + imagen de precios una vez · líneas con imagen una vez ·
promo completa · combos agotados sin precios · pedir otra vez la foto = no la repite · padrón = precio + abono +
"¿te paso las cuentas?" · envío Perú 150 USD · vitaminas 315 765 2850 · "muy caro" = promo sin bajar precio ·
cuentas OK · Telegram OK · comprobante = escala y se calla. Ningún aviso a la encargada.
Corregido tras pruebas: a cliente de afuera no se le ofrecen cuentas (Western Union vía encargada); fuera
"¿Te ayudo con algo más?".

## Candado contra respuestas dobles (28-nov-2026)
Causa real de los dobles (no era ElevenLabs): si el cliente escribe mientras Victor está respondiendo, UChat arranca
una segunda corrida del agente que repite la misma respuesta e ignora el mensaje nuevo (reproducido en chat web).
Arreglo en UChat (publicado):
- Main Flow → "Filtro tags (OR)": grupo nuevo `victor_ocupado` → Send Message #1 (espera 10 s + 10 s) → Action #1 (agente).
- Otherwise → Action #3 (Add Tag `victor_ocupado`) → Action #1 (agente).
- Quitan `victor_ocupado` al terminar: G - Responder Directo (STOP), F3 - Exhibicion (Marcar+Stop), L - Enviar Lineas
  (Tags + Stop), A - Welcome (Action #2), B - Enviar Telegram (Action #3), C - Enviar Cuentas (STOP).
- Si la etiqueta quedara pegada, el siguiente mensaje solo espera 20 s más (no se queda mudo).
Probado: "padrón" + "¿en giro?" a los 12 s → 2 respuestas distintas, sin repetir; exhibición + envío a Cali → imagen 1 vez.

ElevenLabs: el nodo TTS falla siempre y todo sale por "If request failed" en texto (0 audios del bot el 27 y 28-nov,
`audio_url` vacío). No aparece en Error Logs; revisar créditos/API key de ElevenLabs.
Regla dura 16: mensajes de máximo 45 palabras (mediana medida antes: 325 caracteres).

## Revisión 26-nov-2026 (111 chats / 48 h)
| Error | Causa | Arreglo |
|---|---|---|
| Mensajes repetidos (saludo ×3, imagen ×2, cuentas ×2) | Nodo AI Agent: Input complete timeout vacío, Smart Delay 3 s | 7 s y 7 s (Main Flow, publicado) |
| Pierde el hilo, se enreda | `max_rounds` 10 | 40 · max_tokens 600 |
| No ve fotos ni comprobantes del cliente | Image handling `text_only` | Process immediately |
| Mudo después de mandar cuentas (Zelle, fotos, "estoy en Tarazá", audios) | `enviar_cuentas` pone la etiqueta `esperando_pantallazo` y el filtro del Main Flow la bloqueaba | Filtro solo con `ya_escalado` |
| Cuentas antes de tiempo ("quiero un creston negro" → cuentas) | Descripción de `enviar_cuentas` (casos D/E) y árbol de decisión punto 4 | Solo con precio + proceso dados y "sí" claro; combos agotados no llevan cuentas |
| Fotos: Telegram repetido, cliente sin ver nada | Regla de fotos | 1º imagen de exhibición, 2º Telegram una vez, 3º recordar |
| Inventó envío a Perú "500-700 dólares" | Sin regla de costo internacional | Nunca cifra: escalar |

Se agregó en Information el bloque **CONCIENCIA DE VICTOR** (qué ya mandé, varios mensajes = uno, responder primero
lo que preguntó, seguir el hilo, seguir atendiendo tras cuentas, no inventar líneas ni envío internacional).
Tono y forma de vender: SIN cambios.

## Pendiente del negocio
- Chats con `ya_escalado` quedan mudos hasta que el asesor conteste (hubo clientes con comprobante esperando).
- Rotar el token API de UChat de esta cuenta (se pegó en el chat).

## Revisión 27-nov-2026 (67 chats / 36 h)
| Error / dato | Causa | Arreglo |
|---|---|---|
| Respuestas dobles (Pablo 8:57, Edwin 6:44, David 00:10) | El cliente escribe otra vez mientras Victor ya está respondiendo (respuesta tardaba ~19 s: Smart Delay 7 s + espera 7 s + ~3 s de IA) | Input complete **10 s** (junta ráfagas de hasta 10 s) y **Smart Delay eliminado** del Main Flow (publicado). Respuesta queda en ~12 s |
| Teléfono del hermano escrito en letras | Constraints #11 obligaba a escribir teléfonos en palabras | Teléfonos SIEMPRE en dígitos (Constraints, Skills, regla dura 13) |
| Envío internacional sin precio | Faltaba el dato del dueño | Ecuador US$50, Perú US$150, Venezuela US$70 por ejemplar; Panamá → sede 6889-5322; pagos de fuera solo Western Union |
| Combos "vuelven en ~2 meses" | Dato viejo | Próxima tanda a finales de diciembre (Skills, Information, enviar_combos) |
| Galería sin abono | — | Todos ponen abono; explicación empática con las palabras de Victor (vive lejos de la finca, galería personalizada; si solo quiere mirar → Telegram/Facebook; abono se descuenta y se devuelve) |

Nota: la duplicación no se puede eliminar al 100 % desde UChat: si el cliente escribe justo mientras Victor está contestando, UChat arranca una segunda respuesta. Revisar los chats del 28-nov.

## Bots Venta 2.0 aplicado (26-nov, noche)
| Pieza | Dónde |
|---|---|
| Verdad del dueño | `data/verdad-dueno-rancho.json` (precios, promo, combos agotados, proceso, envíos, pagos, 37 líneas, **pendientes**) |
| Reglas duras (cada una = error real) | `bot_uchat/09_REGLAS_DURAS_RANCHO.md` |
| Bot fields (chips al inicio de Information) | `catalogo_cod` f276483v19424311 · `reglas_cod` f276483v19424313 — `npx tsx scripts/gen-botfields-rancho.ts --subir` |
| Tests | `tests/rancho.test.ts` (precios, combos sin precio, sin envío internacional inventado, reglas, reporte) |
| Function Prompt con CUÁNDO | presentar_general, enviar_exhibicion, enviar_telegram, enviar_lineas, responder, escalar_humano, enviar_cuentas |
| Avisos a la encargada | Plantillas notif_lead_pago / notif_escalamiento / notif_lead_otro_canal fallaban (#131008 parámetro vacío): cada variable lleva texto fijo delante ("Interés:", "Resumen:", "Razón:") |
| Reporte diario | `lib/reporte/diario.ts` marca `rancho-estrellas` (lee chats por API con `RANCHO_UCHAT_API_TOKEN`, juez propio, pedidos = cuentas enviadas) · cron `45 5 * * *` (00:45 Colombia) |

## Lista obligatoria (sección 9 de la skill)
- [x] Verdad del dueño en JSON, sin inventar; pendientes listados para preguntarle.
- [x] Una sola fuente de precios: catálogo en bot field que manda sobre el prompt.
- [ ] Cerebro de productos — NO APLICA: 4 ejemplares fijos, sin búsqueda en catálogo.
- [ ] Marcas separadas — NO APLICA dentro del bot; productos/droga van al número de Rooster y rifas a su número.
- [x] Prompt con tono original + blindaje; Skills 19.860/20.000; catálogo y reglas en bot fields; verificado tras guardar.
- [ ] crear_pedido con candados — NO APLICA: el negocio no registra pedidos en la plataforma; el abono lo confirma la encargada.
- [x] Herramientas UChat: Input complete 10 s, sin Smart Delay (27-nov), Idle 10, imágenes Process, max_rounds 40, max_tokens 600, Function Prompts, Error Logs revisados y corregidos.
- [~] `npm test` verde (217) · validador OpenAI y revisión del reporte PENDIENTES: la clave de OpenAI en Vercel/local responde 401.
- [~] Reporte diario: código y cron listos; falta `RANCHO_UCHAT_API_TOKEN` en Vercel (lo pone fily) y clave OpenAI válida.
- [ ] Live Chat — NO APLICA (el Rancho atiende en UChat).

## Combos navideños (29-nov-2026)

El dueño sacó los combos de 2 meses (flyer "Combos Navideños", del 1 al 31 de diciembre, 50 machos y 50 hembras).
- Precios, plan separe (mitad y mitad máximo en un mes), líneas de los combos y "la pluma no se escoge": `data/verdad-dueno-rancho.json` → `catalogo_cod`; regla 17 en `09_REGLAS_DURAS_RANCHO.md`.
- `enviar_combos` reactivada (descripción y prompt en `prompt/6_fn_enviar_combos*.txt`). El subflujo **E - Enviar Combos** manda el flyer de precios, el texto del plan separe (`prompt/7_subflow_combos_texto.txt`) y el flyer de líneas; su STOP ahora quita `victor_ocupado`.
- `consultar_compra` ya no se dispara con "los pollitos" a secas (solo clientes que ya pagaron); `enviar_exhibicion`, `enviar_cuentas` y `responder` ya no dicen "agotados".
- Lección: el bot leía "del 1 al 31 de diciembre" y, siendo 29-nov, respondía "apenas salgan". El catálogo dice "YA SALIERON". Y si en el chat ya había dicho "agotados", lo repetía por coherencia: Skills e Information dicen que eso cambió.
- Probado en el chat web: "ya hay pollitos? quiero uno pa padre" → flyers + texto; "1 macho y 2 hembras, ¿color?" → quinientos mil, mitad y mitad, línea sí, color no; "pasame las cuentas" → cuentas con el plan separe.
- 29-nov (tarde): el dueño reportó que Victor decía "una sola línea por combo". Corregido: un combo SÍ puede llevar varias líneas (catálogo, regla 17, Skills, enviar_combos, responder, enviar_cuentas). Probado: "¿macho Mon Diez y hembras Diamante Azul en el mismo combo?" → "Claro que sí mi león, en el combo podés escoger varias líneas".

## Combos: una sola imagen y saludo único (30-nov-2026)
Chat real 6:02 p. m.: saludo ×2, flyer de combos + texto de 11 líneas + flyer de líneas, y Victor contradijo a la encargada
("despachamos a partir del 8 de diciembre" → "ya hay listos para envío inmediato").
- **E - Enviar Combos** (SIN y CON audio): quitado el flyer de líneas; queda UNA imagen (precios) + texto de 4 líneas
  (`prompt/7_subflow_combos_texto.txt`). El flyer de líneas solo sale con enviar_lineas. Publicado.
- **A - Welcome**: Condition al inicio — si ya tiene `saludo_recibido` → Action #2 (quita `victor_ocupado`) → STOP, sin
  repetir el saludo. Publicado.
- Despacho de combos: "a partir del 8 de diciembre" (dato de la encargada) en catálogo, regla 17, Skills y enviar_combos;
  nunca "envío inmediato"; si la encargada ya dio una fecha en el chat, esa manda. Test en `tests/rancho.test.ts`.
- Probado en chat web: "Hola" repetido = sin saludo; "lo de los pollitos" = 1 imagen + 4 líneas; "¿envío inmediato?" =
  "se despachan a partir del 8 de diciembre".
- Ojo operación: cuando la encargada escribe desde el celular (WhatsApp Business), UChat pausa al bot; en ese chat el
  cliente quedó 20 min sin respuesta. Las 2 imágenes extra (galería combos + líneas) las mandó ella, no el bot.

## Revisión 1-dic-2026 (75 chats desde el arreglo del 30-nov, 8 pm)
Bien: 0 "envío inmediato", 0 saludos dobles, combos con 1 imagen, mediana 153 caracteres (antes 325), cuentas nunca dobles.
| Error | Arreglo |
|---|---|
| Combo con hembra "Tito Díaz" (no está en las 21 líneas de combos) + "líneas puras, nada de inbridos" | regla 9: dos listas (grandes 37 / combos 21), "esa línea no la tengo en los combos", sin pureza inventada |
| "Arriba te dejé el Telegram" sin haberlo mandado (2 chats) | regla 5: solo si el enlace t.me está en el chat; si no, enviar_telegram |
| "¿Te ayudo con algo más?" ×6 | regla 18: cierre sin esa pregunta |
| Pedía gallo pa jugar ya y le ofrecía pollitos | regla 19: lo que busca el cliente manda |
| Imagen + texto de combos ×2 con 3 mensajes en el mismo minuto | PENDIENTE en UChat: candado en E - Enviar Combos (si ya tiene `combos_enviados` → "arriba te dejé los combos") |
Nota: `victor_ocupado` queda puesto en chats escalados (D no lo quita); no afecta porque el filtro para `ya_escalado` primero.
