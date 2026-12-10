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

## Revisión 3-dic-2026 (100 chats, 2–3 dic)
| Error | Arreglo |
|---|---|
| Panamá (+507 "José Luis"): "ya te comunico con la encargada" en vez del número; el dueño quiere el número para TODOS | regla 20 + catálogo (+507 6889-5322, nunca escalar) · Skills/Constraints/responder en archivos (FALTA pegar en UChat) · test |
| 6 dobles el 2-dic: mensaje del anuncio + "Hola/Buenas/audio" 13 s después → promo repetida ~30 s después (el candado no los frena) | regla 21 (subida) · PENDIENTE revisar en el Main Flow por qué el 2º mensaje corre otra vez el agente |
| OpenAI local/Vercel sigue 401 (validador y reporte diario sin juez) | pendiente clave nueva |
Pendiente del dueño: Facebook — responder cada comentario ("te escribí al privado") y por privado mandar a WhatsApp; solo pedidos por WhatsApp.
Pruebas en chat web 3-dic (tarde): Panamá 1er mensaje → +507 6889-5322 OK; pedir pollita/combo después → al inicio vendía; con Skills "# PANAMÁ PRIMERO" (al final) + Constraints 12 (pegados y verificados tras recargar) da el número, pero en un chat que ya tenía precios todavía menciona el precio. Anuncio + "Buenas" a 12 s → DOBLE reproducido (mismo texto a 12 s): el 2º mensaje entra directo al agente, no pasa por el candado. Cuentas OK. Chat web nuevo: saluda al abrir y repite el saludo sin contestar la promo (solo chat web; en WhatsApp no pasa). Webchat nuevo = borrar cookie conv_token.

## Combos agotados y "no repetir" (4-dic-2026)
El dueño: "ya no tengo combos disponibles… salieron cien animalitos… todavía está ofreciendo los combos… repite algunas cosas varias veces".
Revisión de 136 chats (3–4 dic): saludo ×2 (mensaje del anuncio + "Buenas" en el mismo segundo), promo ×2, al mandar cuentas repetía
precio + todo el proceso del abono que acababa de decir, despedidas largas ×7 cuando el cliente solo agradece.
| Cambio | Dónde |
|---|---|
| Combos AGOTADOS: el catálogo ya no lleva tabla de precios, plan separe ni líneas de combos (quedan en `historico` del JSON, no van al bot); se ofrece la promo en cuido o un ejemplar grande; "¿cuándo vuelven?" → "todavía no tengo fecha" | `data/verdad-dueno-rancho.json`, `lib/rancho/botfields.ts` → `catalogo_cod` (subido) |
| Reglas 3, 7, 9, 10, 16, 17 reescritas sin combos; regla 22 NO REPITAS (cuentas sin repetir precio/proceso, gracias = una frase corta) | `09_REGLAS_DURAS_RANCHO.md` → `reglas_cod` (subido) |
| Skills sección 6 = combos agotados; "sí" a "¿te cuento cómo apartás?" = explicar el abono, no cuentas | `prompt/2_skills.txt` (pegado, verificado tras recargar) |
| Information sin combos | `prompt/3_information.txt` (pegado, chips intactos) |
| enviar_combos DESACTIVADA (ya no estaba conectada al agente); responder, enviar_cuentas, consultar_compra, enviar_exhibicion sin combos; enviar_cuentas corto según lo que ya se dijo | AI Functions (guardadas y verificadas) |
Probado en chat web: "pollito pa padre" → "se me acabaron" + promo; "1 macho y 2 hembras, ¿cuándo vuelven?" → sin precio, "todavía no tengo fecha";
promo → "sí, cuéntame" → explica el abono → "pásame las cuentas" → cuentas con 1 línea corta; "gracias" ×2 → "Amén mi león, bendiciones." (corta; el agente
siempre contesta algo, no puede quedarse callado). Contactos de prueba nuevos con `prueba_bot`: f276483u1090483471, f276483u1090487571 (excluidos del reporte).
PENDIENTE: el saludo fijo sale dos veces cuando llegan dos mensajes en el mismo segundo (dos corridas del A - Welcome a la vez); se arregla en el flujo, no en el prompt.
Respaldo del vivo antes de pegar: `respaldo_2026-12-04/` (fuera de git).

## Respuestas dobles: el reintento pregunta al backend (8-dic-2026)
Síntoma: 4 de 69 chats (Uriel, Fernando, Ivan, Pedro) recibieron la misma respuesta dos veces, ~30 s aparte, cuando el
cliente mandó un 2º mensaje mientras Victor respondía. Reproducido en el chat web.
Causa: tras la espera de 20 s, **Condition #2 lee el estado VIEJO del contacto** (el de cuando llegó el 2º mensaje):
ve `victor_ocupado` aunque la respuesta ya lo quitó, y SIEMPRE vuelve a correr el agente → repite lo ya dicho.
(Probado: el sondeo de etiquetas mostró `victor_ocupado` quitado a los :44 y vuelto a poner a los :05.)
Lo que NO sirvió: darle al agente un "Custom input text" de aviso ("si ya contestaste, NADA_NUEVO") — lo ignoró y repitió
idéntico; además ese campo apaga el procesamiento de audios e imágenes (13 % de los mensajes son audio).
Arreglo (publicado):
- Main Flow, camino de reintento: Action #4 (quita candado) → 🛡 Reintento: ¿escalado? → **🌐 ¿Ya se respondió? (backend)**
  [Set `victor_reintento`=si · External Request POST `https://animalsdeluxe.com/api/rancho/reintento` con
  `{"user_ns":"{{user_ns}}"}` y header `x-reintento-key`; mapea `$.responder` → `victor_reintento`; si falla → Action #3]
  → **¿Responder otra vez?** (`victor_reintento` = no → termina callado; si no → Action #3 → agente normal).
- Backend `lib/rancho/reintento.ts` lee el chat FRESCO por API y decide: mensaje del cliente después de la última respuesta
  → sí; audio/foto mientras respondía → sí; si no, ¿la respuesta ya cubre los mensajes que llegaron en los 20 s previos?
  Juez OpenAI si hay clave válida (hoy la de Vercel NO sirve: 401), si no reglas (`cubiertoPorReglas`: relleno, precio
  pedido y dado, palabras con contenido presentes en la respuesta, sinónimos fotos/envío/pago). Ante falla → sí.
- Env en Vercel (producción): `RANCHO_UCHAT_API_TOKEN`, `RANCHO_REINTENTO_KEY` (copia en `.env.local`).
- Simulación sobre 72 h reales: 52 casos de "2º mensaje mientras respondía" → calla en 5 (todos duplicados correctos), responde en 47.
- Pruebas en el chat web: "promo de cuido" + "a que precio" → 1 sola respuesta (`victor_reintento`=no);
  "crestón cuánto vale" + "envío a Medellín" → contesta aparte lo de Medellín (`victor_reintento`=si).
- Tests: `tests/rancho.test.ts` (casos "doble: …").
Pendiente: el agente a veces repite el precio en la 2ª respuesta aunque conteste lo nuevo (estilo del prompt, regla 22).
Restos inofensivos: campo `victor_txt_run` y etiqueta `dbg_reintento` (de la prueba que no sirvió), sin uso.

## Dobles por carrera: revisión antes de enviar (9-dic-2026)
Revisión de 47 chats (20 h después del reintento): quedaban 3 dobles en 2 chats, ya no a ~30 s (camino del reintento)
sino a ~14–17 s: el mensaje del cliente llega en el MISMO segundo en que el bot responde, antes de que el STOP pare al
agente → entra directo al agente (sin candado) y repite casi lo mismo, ignorando lo nuevo (pangue.ortiz "envío a Albán",
Daniel con videos). Otro: tras "👆 Ya te pasé las cuentas" el reintento corrió bien (había pregunta nueva) pero el agente
volvió a llamar enviar_cuentas (subflujo C, sin esta revisión).
- **G - Responder Directo**: Start → **🧹 ¿Ya lo dije? (backend)** [Set `victor_enviar`(f276483v19636979)=si · POST
  `https://animalsdeluxe.com/api/rancho/duplicado` `{"user_ns":"{{user_ns}}","texto":"{{respuesta}}"}` con `x-reintento-key`;
  `$.enviar` → `victor_enviar`; si falla → Action #2] → **¿Mandar?** (`victor_enviar` = no → 🛑 STOP sin mandar; si no → Action #2).
- Backend `decidirEnvio` (lib/rancho/reintento.ts): "no" si el bot mandó un texto con ≥60 % de palabras en común
  (sobre el más largo) en los últimos 60 s. Textos de menos de 4 palabras y mensajes del asesor no cuentan. La ruta
  tolera JSON roto (UChat no escapa comillas ni saltos de línea).
- Simulación en 4 días (241 chats, 799 respuestas): bloquea 20, todas repeticiones. Con ventana de 90 s bloqueaba 1 legítima → 60 s.
- Probado en el chat web (respuesta normal sale, log `rancho_duplicado … si`) y con un cliente real (parecido 0.38 → sale).
- Pendiente: el mismo chequeo en C - Enviar Cuentas (mensaje fijo "👆 Ya te pasé las cuentas" repetido).

## ElevenLabs desconectado + el agente sabe que ya respondió (10-dic-2026)
Caso real (Torres, 9-dic 18:38): foto + "Q vale ese" en el mismo segundo de la respuesta → el MISMO texto otra vez a los 16 s.
Reproducido en el chat web. Con los logs se vio que la segunda copia NO pasa por G - Responder Directo: el agente la manda
como texto directo, sin función, sin revisión y dejando el candado puesto. Causa: la función `responder` no le devolvía nada
al agente → en su historial la respuesta "no había salido" y la volvía a mandar igual.
- **G - Responder Directo**: Start → **⏹ Parar agente ya** [AI Function Result "OK: mensaje entregado al cliente." · Stop AI
  Agent] → 🧹 ¿Ya lo dije? → ¿Mandar? → Send Message #2 (texto) → 🛑 STOP. Así un mensaje que llega mientras se envía
  pasa por el candado del Main Flow (espera + /api/rancho/reintento) en vez de entrar al agente.
- **ElevenLabs desconectado** (nunca mandó un audio; cada respuesta esperaba a que fallara): en G, C, B - Enviar Telegram,
  D, A, E, L y F3 lo que apuntaba al TTS ahora va directo al texto de respaldo. Nodos TTS quedan sueltos (reconectables).
  Siguen conectados en B - Telegram Redirect, E3 - Combos Guard Envio y H - Escalar Silencioso: ahí no hay texto de respaldo
  (si el TTS falla no mandan nada, igual que antes).
- /api/rancho/duplicado: solo cuenta como doble si el cliente NO escribió más de 1 s después del mensaje parecido
  (si volvió a preguntar "¿qué vale?", la respuesta sale). Simulación 5 días: 1101 respuestas, 15–16 bloqueadas, todas repetidas.
- Pruebas chat web: "q vale el padrón" + "q vale ese" a 11 s → 1 respuesta; "crestón" + "¿mandan a Pasto?" → 1 respuesta con
  las dos cosas; "q vale la gallina" + "si firma q vale" → la 2ª ya no es copia.
