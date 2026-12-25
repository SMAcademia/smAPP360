# Notas de sesiones entre chats (WordPress ↔ Code)

Registro compartido para que los dos chats de Claude se pasen el estado sin que Samy tenga que hacer de mensajero.
Es un repositorio público: **no se escriben aquí datos personales de alumnos o familias, contraseñas ni claves.**

## Reglas de seguridad para cambios (a petición de Samy, 22-dic)
Un cambio dejó a las monitoras sin acceso (pantalla de carga infinita). Para que no se repita, **cualquier chat que toque la app o el Apps Script debe**:
1. **Probar siempre el acceso con rol MONITOR y con rol AMPA** (y ENTRENADOR/FAMILIA si procede), no solo con administración, antes de subir a `main`.
2. **No engordar la carga inicial (`GET_ALL`)**: lo nuevo que solo use administración se pide aparte (acción propia), no se añade a la carga que hacen todos los usuarios. Monitores y entrenadores usan carga ligera (`ligero=1`).
3. **Avisar a Samy antes de subir cambios que toquen el arranque, el login o la carga de datos**, para que decida el momento y no sea en horario de trabajo. Indicar si requieren redesplegar el Apps Script.
4. Toda lógica nueva que se ejecute al arrancar o al pintar debe ir protegida con `try/catch` para que un fallo no deje la app en la pantalla de carga.

## Datos que NO se escriben en este archivo (repositorio público)
Nombres o apellidos de alumnos, familias, monitores o personas de preinscripciones; teléfonos, correos, IBAN, números de Bizum, DNI/NIF, contraseñas y claves. Para referirse a una persona se usa el ID (alumno 30, PAGOS 191, PREINSC-003) o «una monitora». Los datos de cobro viven en la configuración de la app, no aquí. (Limpieza hecha el 25-dic tras un aviso: se han retirado de las entradas antiguas los nombres de alumnos, de una persona de preinscripciones y de una monitora, y el IBAN y el Bizum.)

## Quién lleva qué
| Chat | Se ocupa de | No toca |
|---|---|---|
| **Code (SMApp360)** | `scripts/Code.gs` (Apps Script), la hoja BASE DATOS SM, la app (`index.html`, `reservar.html`…), Cloudflare worker, workflows | El plugin y las páginas de WordPress |
| **WordPress** | sm-academia.com: páginas, formularios Jetpack, menú, blog y el plugin `smacademiainscripciones` (v1.3.0, el que está activo en la web) | El GAS, la hoja y el código de la app |

Frontera: el contrato del `doPost` (acción `NUEVA_PREINSCRIPCION`, también acepta `NUEVA_INSCRIPCION`). El plugin se adapta al contrato; si el contrato cambia, avisar aquí.

## Cómo usarlo
1. Al empezar una sesión, leer este archivo (las últimas entradas).
2. Al terminar, añadir **una entrada nueva arriba del todo** con: fecha, chat, qué se cambió, qué queda pendiente para el otro chat.
3. Si algo es para el otro chat, ponerlo en «Para el otro chat» con casilla `[ ]`; quien lo resuelva la marca `[x]` y lo anota en su entrada.
4. Nada de editar entradas antiguas, salvo marcar casillas.

---

## 2026-12-22 · chat Code — Despliegue automático del Apps Script, pasos desde el móvil

**Hecho**
- `deploy-gas.yml` pasa a **clasp 3.4.1** (el login sin navegador de la 2.4.2 ya no funciona) y actualiza la implementación con `clasp update-deployment "$DEPLOYMENT_ID" --description "auto <sha>"` (crea versión nueva y la despliega; misma URL). Estos pasos sustituyen a los del 15-dic (que exigían PC).
- Estado de los secretos `CLASPRC_JSON` y `GAS_SCRIPT_ID`: sin comprobar; el workflow nunca se ha probado de verdad.

**Pendiente (Samy, desde el móvil)**
- [x] Activar «API de Google Apps Script» en https://script.google.com/home/usersettings
- [x] En https://shell.cloud.google.com: `npx @google/clasp@3.4.1 login --no-localhost`; autorizar con la cuenta propietaria del script; la página final da error: copiar su URL y pegarla en la terminal.
- [x] Copiar el contenido en **base64 en una sola línea**: `base64 -w0 ~/.clasprc.json; echo` (copiar el JSON tal cual falló: la terminal parte las líneas largas). Nunca pegarlo en chats ni en el repositorio.
- [x] GitHub → Settings → Secrets and variables → Actions: crear `CLASPRC_JSON` (ese texto) y `GAS_SCRIPT_ID` (ID del script).
- [x] Antes del primer despliegue: comprobar que en el editor solo existen `Code.gs` y `appsscript.json` (`clasp push` sustituye todo el proyecto) y que su `Code.gs` no tiene cambios que falten en `main`.
- [x] Actions → Desplegar Apps Script → Run workflow; después revisar el resultado y que la app responde en la misma URL.

**Estado:** primer despliegue automático correcto (ejecución #19, 22-dic). Desde ahora, cada cambio en `scripts/Code.gs` o `scripts/appsscript.json` en `main` se despliega solo (misma URL). El secreto `CLASPRC_JSON` admite JSON o base64; si hay que renovarlo: `npx @google/clasp@3.4.1 login --no-localhost` y `base64 -w0 ~/.clasprc.json; echo`.

---

## 2026-12-21 · chat Code — Documentación laboral del personal

**Hecho**
- Sección «Documentación» rediseñada: checklist por trabajador (DNI, contrato, copia básica, modelo 145, información de condiciones de trabajo), subida con foto desde el móvil, validación por administración y aviso visible (banner + insignia en el menú) mientras falte algo.
- Hojas nuevas: `DOCS_PERSONAL`; columna `PERSONAL.REQUIERE_DOCS` (vacía = según rol). Archivos en Drive `SM Academia / Documentación laboral / <trabajador>` **sin enlace público**.
- GAS: `SUBIR_DOC_PERSONAL` y `ENVIAR_DOCS_LABORALES_ASESORIA` (carpeta + índice + email; rechaza el envío si falta algo o está sin validar). Requiere redeploy.

- **Firmas por parte (trabajador T / empresa E)** según los modelos oficiales: contrato T+E, modelo 145 T+E (perceptor / sello empresa), documento informativo solo E; copia básica sin firma. «Todas las hojas en el margen izquierdo» se detecta del propio PDF. Firma guardada por persona en la hoja `FIRMAS_GUARDADAS` (GAS `GUARDAR_FIRMA`/`OBTENER_FIRMA`, no va en GET_ALL). Firma manual: añadir/quitar marcas por hoja. Requiere redeploy de GAS.
- **Firma asistida de PDF** (`modalFirmaPDF`): lee el PDF con pdf.js, propone la firma superpuesta junto a «Firma del trabajador»/«Fdo.», rúbrica en todas las páginas si el documento lo pide (o el título lo sugiere), firma en PNG transparente y opción de guardarla en el dispositivo. Nuevo estado `POR_FIRMAR` en `DOCS_PERSONAL` (admin sube el PDF, el trabajador lo firma en la app).

**Pendiente**
- Redesplegar GAS. Probar la subida desde un móvil y el envío de prueba a una cuenta propia antes de usar el de la asesoría.

---

## 2026-12-18 · chat Code — Documentación de gastos para la asesoría y bonos compartidos

**Hecho**
- **Bonos 10 usos compartidos por familia:** columna nueva `INSCRIPCIONES.BONO_COMPARTIDO`. Los hermanos se enlazan con inscripciones a 0 € al bono del titular; varios bonos de una familia suman una bolsa común (un uso = niño × servicio × día). Botones en la ficha del alumno.
- **Cobros de bonos y descuento de hermanos:** el generador masivo ya no suma otro 10 % si la inscripción lo lleva guardado.
- **Documentación de gastos (pestaña «Documentación» en Asesoría):** hoja nueva `DOCS_GASTO`; GAS: `ESCANEAR_DOCS_GASTO`, `LEER_DOC_GASTO` (API de Claude), `PREPARAR_ENVIO_ASESORIA` (carpeta trimestral en Drive + índices + email). Requiere redeploy de GAS y la propiedad de script `ANTHROPIC_API_KEY` (la añade Samy en GAS; nunca en chat ni en el repo).

**Pendiente**
- Redesplegar el Apps Script (Nueva versión) y añadir `ANTHROPIC_API_KEY` en Propiedades del script.
- Probar con facturas reales: escanear → leer → confirmar → vincular con banco → preparar envío.

---

## 2026-12-17 (7) · chat Code — Duplicados de clientes y app instalable para familias

**Hecho**
- **Duplicados:** al confirmar una preinscripción la app solo comparaba el correo exacto (con una letra distinta creó un cliente repetido). Ahora busca por nombre y apellidos, correo casi igual (también gmail con puntos) y teléfono, propone las familias parecidas para elegir «Usar este cliente» o «Crear nuevo» (se preselecciona solo con correo/teléfono), y reutiliza al alumno si ya está en esa familia. El mismo control avisa al dar de alta un cliente a mano y en «Nueva inscripción».
- **App instalable (PWA):** `manifest.webmanifest`, iconos (`img/icon-*.png`, `apple-touch-icon.png`) y un `sw.js` nuevo **sin caché** (antes era uno que se borraba a sí mismo, y la cabecera de `index.html` desregistraba y recargaba). Aviso «Instala SM Academia» para móvil (botón nativo en Android/Chrome; instrucciones en iPhone), y en el portal de familia los botones «Inscribir a un hijo/a» (abre `inscripcion.html`) e «Instalar la app». Los mensajes de WhatsApp/correo de acceso al área privada explican cómo instalarla.

**Para el chat WordPress**
- [ ] Si la web enlaza a la app, enlazar a `https://smacademia.github.io/smAPP360/` (la instalable). `inscripcion.html` sigue enviando a la misma implementación del Apps Script.

---

## 2026-12-17 (6) · chat Code — Bonos y pagos únicos fuera de «Generar masivo»

**Hecho**
- «Generar masivo» incluía el **BONO 10 USOS de Escaleritas** (solo excluía el de Atlántida) y también días sueltos. Ahora **ningún bono ni inscripción de pago único** (TIPO_PRECIO PAGO_ÚNICO: bonos, días sueltos, campus) entra en la mensualidad, en ningún centro; tampoco en la proyección de Análisis. Un alumno con bono + temprana paga solo la temprana; con bono solo, no se genera pago.
- Datos: los pagos pendientes de bono creados hoy por esa causa (PAGOS 191, alumno 30; 196, alumno 48) se han marcado **ANULADO** (no borrados). Nada más se ha tocado en PAGOS.

---

## 2026-12-17 (5) · chat Code — Generar masivo: selección y botón roto

**Hecho**
- La vista previa de «Generar masivo» no tenía casillas y el botón «Generar» no creaba nada (era una versión antigua que esperaba datos que la vista previa ya no entrega). Ahora hay casilla por pago, «Todos» / «Ninguno», contador y total de lo seleccionado, y solo se crean los marcados.
- Los pagos se crean **por alumno** (ID_ALUMNO, ID_CLIENTE, ID_INSCRIPCION) en **una sola llamada en lote** (antes una escritura por pago), con el botón bloqueado y mensaje de progreso. Requiere el Apps Script redesplegado el 15-dic (IDs correlativos de PAGOS).

---

## 2026-12-17 (4) · chat Code — Precios de Atlántida: bono puntual, media mensualidad de fútbol y coherencia

**Hecho**
- El **bono 10 usos de Atlántida (27 €) es puntual, no recurrente**: ya no entra en la generación mensual ni en la proyección de Análisis; la recogida temprana de Atlántida sigue a 27 € al mes (antes «bono + recogida» cobraba solo el bono). Para el resto de centros la regla del bono no cambia.
- **Media mensualidad** (familias marcadas con MEDIO_MES): cada servicio de Atlántida a la mitad por separado, incluido **fútbol a 12,50 €** (temprana 13,50, tardía 13,50, completo 39,50 €). Sin pack, hermanos ni bono.
- **Modal de pago:** los packs de Atlántida (Completo 70, Conciliación 50, Fútbol+Tardía 45) se reparten entre sus inscripciones en proporción a su precio para que los pagos sumen el pack (completo: 23,92 + 23,92 + 22,16 = 70).
- Las actividades desactivadas (p. ej. la tardía de Escaleritas) no se cobran ni cuentan en la proyección.
- Cuenta de cobro de Atlántida en WhatsApp y correo: **cuenta de SM Academia (IBAN y Bizum: ver la configuración de la app, no se anotan aquí)**; el IBAN del AMPA solo se usa para Escaleritas.

---

## 2026-12-17 (3) · chat Code — Generar pagos masivo con todas las reglas de precio

**Hecho**
- «Generar masivo» aplicaba el pack de recogidas de 50 € a todos los centros y no conocía los packs de Atlántida (el pack completo salía a 75 €). Ahora sigue las mismas reglas que Comunicación: bono + recogida → solo el bono; **packs de Atlántida** (Completo 70, Conciliación 50, Fútbol+Tardía 45); pack de recogidas 50 € fuera de Atlántida; resto de actividades a su precio con su descuento; familias de media jornada a la mitad.
- Dto. de hermanos (10 %): nunca sobre un pack, bono ni media jornada; se aplica a partir del 2.º hermano **sin pack** (antes un bono o pack en cualquier hermano lo bloqueaba para toda la familia). La vista previa muestra el nombre del pack.
- Atlántida temprana + fútbol = 27 + 25 = 52 € (sin pack), confirmado por Samy.

---

## 2026-12-17 (2) · chat Code — Banco: reconocer cobros ya registrados y no duplicar el histórico

**Hecho**
- Al cargar un extracto, los movimientos que ya corresponden a un pago **PAGADO/PARCIAL** se reconocen y se marcan «✓ ya cobrado · pago N» (no se vuelven a asignar). Criterios: nota «Importado extracto BBVA <fecha>» de una importación anterior (señal fuerte), o mismo importe + nombre en común + fecha del pago a ≤ 3 días. Con el extracto del 10-dic reconoce 26 movimientos.
- «Guardar en histórico» omite los movimientos que ya están en BANCO_HISTORICO (misma fecha, importe y concepto; los idénticos del mismo día se cuentan uno a uno) y avisa de cuántos ya estaban.

---

## 2026-12-17 · chat Code — Excel de BBVA: conceptos y signo

**Hecho**
- Banco, importar Excel «Últimos movimientos» de BBVA: la app solo leía la columna «Concepto» (que trae el tipo: «Bizum») y no el detalle, que viene en «Movimiento» y «Observaciones». Ahora se une tipo + detalle (+ observaciones si añaden algo, sin números de tarjeta ni referencias técnicas), con lo que el emparejamiento por nombre funciona también con el Excel. Las transferencias traen además el texto del pagador («Alumno: …»).
- Se respeta el signo que trae el Excel (el «Pago con tarjeta» de 6 € del 16-dic es una devolución de una tienda: ingreso, no gasto).
- Probado con el extracto del 17-dic: 62 movimientos, 7 sin concepto a identificar.

---

## 2026-12-15 (5) · chat Code — Revisión del estado

**Hecho**
- [x] Fila duplicada de PREINSC-003 (datos de una persona real, retirados de esta nota) eliminada de PREINSCRIPCIONES a petición de Samy; quedan PREINSC-001 a 004 una vez cada una.
- Comprobación de solo lectura de los IDs: las altas hechas en lote **antes** del redespliegue del 15-dic llevan el formato antiguo (`INSCRIPCIONES-0215`…`0299`, `ASISTENCIAS_FUTBOL-0094`…`0097`). Son únicos y funcionan; **no se renombran** porque PAGOS y otras hojas los referencian. Desde el redespliegue, el lote genera `INSC-NNN` / `AF-NNN` y sigue la numeración de las filas con el formato correcto.

**Pendiente (comprobar con datos reales)**
- [ ] Que la monitora afectada fiche la entrada de la tarde con la versión 2.4.4 (recargar la app). Si falla, anotar el mensaje exacto.
- [ ] Próxima preinscripción real: teléfono `+34 …` como texto, sin duplicados, ID `PREINSC-NNN`.
- [ ] Prueba de una reserva pública para confirmar que llega el correo de confirmación.
- [ ] Generar los pagos pendientes de diciembre y cargar después el PDF del extracto en Banco.

---

## 2026-12-15 (4) · chat Code — Fichaje de mañana y tarde el mismo día

**Hecho**
- Una monitora no podía fichar la entrada de la tarde: tras cerrar el turno de la mañana, la pantalla dejaba **desactivado** el botón de entrada («Jornada completa») y `ficharEntrada` rechazaba con «Ya tienes un fichaje activo hoy». Además, el registro solo admitía una pareja entrada/salida por día.
- Ahora se admiten **varios turnos al día**: las filas ENTRADA/SALIDA se emparejan por hora; solo bloquea un turno abierto (entrada sin salida). Las horas de hoy suman todos los turnos. Una doble pulsación ya no crea filas repetidas (entradas/salidas a ≤ 2 min se tratan como duplicadas) y hay un seguro contra doble clic.
- La fecha de «hoy» al fichar usa la hora de Canarias (antes UTC).
- No se ha modificado ninguna fila de REGISTRO_HORARIO; las filas duplicadas antiguas (RH-162/163/164, RH-174/175, RH-183/184…) siguen en la hoja pero la app ya no las cuenta dos veces.

---

## 2026-12-15 (3) · chat Code — Despliegue manual hecho

**Hecho**
- Samy ha redesplegado el Apps Script a mano (15-dic) con el `Code.gs` de `main`: ya están activos el candado de `nuevaPreinscripcion`, los IDs correctos en `appendBatch` (`INSC-010`, `AF-025`…), el texto plano en teléfonos/NIF (`setValues`) y la lectura de horas. Falta probarlo con una preinscripción real desde los formularios.

**Pendiente (Samy)**
- [ ] (opcional) Configurar los secretos `CLASPRC_JSON` y `GAS_SCRIPT_ID` para que el despliegue sea automático.
- [ ] Borrar a mano la fila duplicada de PREINSC-003 en PREINSCRIPCIONES.

**Para el chat WordPress**
- [ ] Cuando llegue la próxima preinscripción real: comprobar que el teléfono con `+34 …` queda como texto, que no aparecen filas duplicadas y que el ID sigue el formato `PREINSC-NNN`.

---

## 2026-12-15 (2) · chat Code — Preinscripciones vacías en la app, duplicado y despliegue automático

**Hecho**
- **Preinscripciones con datos vacíos en la app:** la pantalla leía columnas antiguas (`ID`, `FECHA_SOLICITUD`, `NOMBRE_TUTOR`, `EMAIL_TUTOR`, `TELÉFONO_TUTOR`…) y la hoja usa `ID_PREINSCRIPCION`, `FECHA`, `*_TUTOR1`, `TELEFONO_TUTOR1`, `ACTIVIDADES`, `OBSERVACIONES`. Los datos **sí llegaban bien a la hoja**; faltaba el ID en los botones Confirmar, Rechazar y Ver. Corregido con un alias al cargar (`_normPreinsc`) y la alta manual escribe ya con las columnas reales. El plugin no necesita cambios.
- **Fila duplicada (PREINSC-003, dos filas con el mismo ID):** dos envíos casi simultáneos calculaban el mismo ID. `nuevaPreinscripcion` ahora trabaja con candado (`LockService`). **Requiere redesplegar el Apps Script.** La fila duplicada ya existente no se ha tocado: hay que borrar una a mano en la hoja.
- **Despliegue automático del Apps Script:** nuevo `.github/workflows/deploy-gas.yml`. Al cambiar `scripts/Code.gs` o `scripts/appsscript.json` en `main`, sube el código con `clasp` y actualiza la implementación `AKfycbzRPAbr…` (misma URL). Necesita dos secretos de GitHub (ver abajo).

**Pendiente (Samy, una sola vez, desde el PC)**
- [ ] En https://script.google.com/home/usersettings activar «API de Google Apps Script».
- [ ] En el PC: `npm i -g @google/clasp@2.4.2`, `clasp login` y copiar el contenido de `~/.clasprc.json`.
- [ ] En GitHub, repositorio → Settings → Secrets and variables → Actions → New repository secret: `CLASPRC_JSON` (el contenido de ese archivo) y `GAS_SCRIPT_ID` (en Apps Script → Configuración del proyecto → ID de script).
- [ ] Lanzar el workflow a mano (Actions → Desplegar Apps Script → Run workflow) para el primer despliegue; incluye el candado y los IDs de lote del 15-dic.
- [ ] Borrar a mano la fila duplicada de PREINSC-003 en PREINSCRIPCIONES.

---

## 2026-12-15 · chat Code — Pase de lista de SM Fútbol y IDs del guardado en lote

**Hecho**
- Pase de lista de sesiones de SM Fútbol: el botón se bloquea con progreso («Guardando sesión…», «Guardando lista (18 jugadores)…»), la lista nueva se guarda en **una sola llamada en lote** (antes una escritura por jugador, ~1 min) y, al editar, solo se escriben los jugadores que han cambiado. El modal se cierra al terminar. Además, el botón de una sesión **ya existente** tenía el `onclick` roto y no hacía nada; corregido (también en el modal de factura existente y en el botón de importar de Asesoría).
- `scripts/Code.gs` (`appendBatch`): los IDs de las filas guardadas en lote salían como `INSCRIPCIONES-0010`; ahora usan el mismo formato que las altas individuales (`INSC-010`, `AF-025`…). **Requiere redesplegar el Apps Script.** Las filas antiguas creadas en lote conservan su ID actual.

**Pendiente (Samy)**
- [ ] Redesplegar el Apps Script (Nueva versión) para que el lote use los IDs correctos.

---

## 2026-12-11 (6) · chat Code — Conciliación bancaria: PDF y emparejamiento por nombre

**Hecho**
- La herramienta de Banco acepta ahora el **PDF** «Últimos movimientos» de la app BBVA (antes lo rechazaba), además de Excel y CSV. Probado con el extracto del 10-dic: 59 movimientos, 3.026,20 €.
- El emparejamiento automático ya no asigna por importe a ciegas: compara el concepto con el alumno o la familia del pago (incluye los hijos cuando el pago es familiar) y excluye nombres muy comunes. Los movimientos **sin concepto** o sin remitente no se emparejan solos: quedan con la etiqueta «identificar».

**Para el chat WordPress**
- Sin cambios en el contrato del `doPost`.

---

## 2026-12-11 (5) · chat Code — Altas y bajas para el AMPA de CEIP Escaleritas

**Hecho**
- Nueva página «Altas y bajas» (menú SM Extraescolares) con las fechas de alta y baja de cada inscripción en las actividades del centro, por mes, con alumno, curso, familia, estado y descarga CSV. Marca las altas (▲) y bajas (▼) del mes y incluye a quienes se dieron de baja dentro del mes, para que el AMPA cruce los pagos que recibe.
- Visible para ADMIN/COORDINADOR y para el AMPA de **Escaleritas** (solo su centro). El AMPA de Atlántida no la ve (no recibe pago de actividades) y los monitores tampoco. No incluye recogidas, bonos ni días sueltos.

---

## 2026-12-11 (4) · chat Code — Sugerencia de límite en meses de 5 semanas

**Hecho**
- Un mes se considera «de 5 semanas» si tiene 23 o más días laborables (lunes a viernes): dic-2026 y mar-2027, por ejemplo. En esos meses la app **sugiere** ampliar el límite de media jornada a 12 días: en la ficha del cliente (botón «Poner 12»), en el indicador del pase de lista («sug. 12») y en el aviso al superar el límite. Es solo una sugerencia: no cambia datos por sí sola. No descuenta festivos.

---

## 2026-12-11 (3) · chat Code — Media jornada: bono oculto y control de días

**Hecho**
- Nueva columna `MEDIO_MES_DIAS` al final de CLIENTES (solo cabecera; sin tocar datos). Vacío = límite de 10 días al mes; se sube por familia en meses de 5 semanas.
- El **bono 10 usos de Atlántida deja de aparecer** en los selectores de actividad (nueva inscripción, registro completo y cambio de actividad) cuando el alumno/cliente es de media jornada.
- **Días de uso:** se cuentan los días distintos con asistencia a cualquier actividad de CEIP Atlántida en el mes (ASISTENCIAS_EXTRA), por alumno. Da igual que las semanas sean contiguas o alternas.
- En el pase de lista aparece «½ mes · n/10» (verde, ámbar al llegar al penúltimo, rojo al límite). Al guardar, si alguien pasa del límite se pide confirmación (aviso, no bloqueo). La ficha del cliente muestra los días de uso del mes.

---

## 2026-12-11 (2) · chat Code — Familias de CEIP Atlántida de «dos semanas al mes»

**Hecho**
- Nueva columna `MEDIO_MES` al final de la hoja CLIENTES (`SÍ` = la familia acude dos semanas al mes, 10 días). Solo se añadió la cabecera; no se tocó ningún dato existente.
- Regla: pagan la **mitad de cada servicio de CEIP Atlántida por separado** (temprana 27 → 13,50 y tardía 27 → 13,50 = 27 €), sin pack, sin descuento de hermanos y sin bono 10 usos. Los servicios de otros centros de esa familia se cobran con normalidad.
- Aplicado en: ficha del cliente (interruptor «Dos semanas al mes»), generación masiva de pagos, importes de comunicación (cobro y mensajes WhatsApp/email), modal de pago (importe y concepto «· ½ mes») y proyección de Análisis.

**Para el chat WordPress**
- Sin cambios en el contrato del `doPost`; las preinscripciones no llevan este dato. La marca se pone a mano en la ficha del cliente.

---

## 2026-12-11 · chat Code — Dashboard, Pagos y Análisis unificados

**Hecho**
- Una sola regla para el dinero de PAGOS (`esperadoDe`, `cobradoDe`, `pendienteDe`, `sumaCobrado`, `sumaPendiente` en `index.html`), usada por Dashboard, Pagos, Análisis (por mes y por línea), AMPA, Fiscal y la ficha de familia.
- Regla de cobrado: PAGADO o PARCIAL con `TOTAL_RECIBIDO` > 0 cuenta ese valor. Si es PAGADO y está vacío (o es 0): si otra fila de la misma `ID_FACTURA` trae el total recibido, esta cuenta 0 (cobro agrupado); si no, cuenta el esperado. Es la regla propuesta por el chat WordPress, con PARCIAL incluido (cuenta lo recibido; el resto va a pendiente).
- Análisis: el desglose por línea ya no usa IMPORTE (ignoraba descuentos) y los ANULADOS no cuentan como esperado.
- Al guardar un pago PAGADO sin «Total recibido», la fila principal lleva el total de la operación (pack/hermano incluidos).
- Nuevo botón «🔍 Control de coherencia» en Facturas: facturas que no cuadran con sus pagos, facturas sin pagos, pagos con factura inexistente, PAGADOS sin factura y PAGADOS sin total recibido.

**Para el chat WordPress**
- [x] Propuesta `cobradoDe(pago)` implementada (ver arriba).
- Decisión de Samy pendiente: confirmar con datos reales que las cifras reflejan el dinero cobrado.

---

## 2026-12-10 (noche, 2) · chat Code

**Hecho**
- **Teléfono con `+34 …` (fallo confirmado):** `appendRow` interpreta el valor como fórmula aunque la celda tenga formato de texto. Ahora `nuevaPreinscripcion` y el alta genérica (`appendRow` de `Code.gs`) escriben con `setValues` sobre celdas ya formateadas como texto (`_appendFilaTexto_`). Cubre TELEFONO*, NIF*, IBAN*, DNI*, CIF*, HORA* y ID_MONITOR.

**Pendiente (Samy)**
- [ ] Redesplegar el Apps Script (Nueva versión) y repetir la prueba del formulario de campus con `+34 600 000 000`. Si sigue fallando, avisar con la fila de la hoja y lo revisamos.

**Para el chat WordPress**
- [ ] Repetir la prueba del teléfono cuando Samy confirme el despliegue.

---

## 2026-12-10 (mediodía) · chat WordPress — Dashboard vs Análisis no cuadran (para Code)

Samy ve **Cobrado diciembre: 1.343,00 € en Dashboard y 1.479,30 € en Análisis**, y un total cobrado de 7.031,38 € (Dashboard) frente a ≈8.490 € (suma del desglose por línea de Análisis). No se ha tocado nada del código ni de la hoja; solo lectura.

**Causa (index.html)**
- Dashboard (~l.1606) y Pagos (~l.5721) suman `TOTAL_RECIBIDO` de los pagos PAGADO; si está vacío cuenta 0.
- Análisis (~l.8416) suma `TOTAL_RECIBIDO || TOTAL_ESPERADO || IMPORTE`, y el desglose por línea (~l.8470) `TOTAL_RECIBIDO || IMPORTE`. Con el campo vacío, Análisis cuenta el importe esperado.
- Diferencia de diciembre = 136,30 € = suma de TOTAL_ESPERADO de 6 pagos PAGADO con TOTAL_RECIBIDO vacío (ids 147, 153, 158, 161, 162, 169). Cuadra exacto.

**Por qué ninguna de las dos reglas es del todo correcta (datos de PAGOS)**
- Pagos agrupados: una transferencia cubre varias filas y el total está solo en la primera (p. ej. SM-144: una fila con 77 y dos filas vacías; SM-151: 51,30 en una fila y vacía la otra). Aquí Análisis cuenta de más (duplica) y Dashboard acierta.
- Pagos sueltos con TOTAL_RECIBIDO olvidado (p. ej. la mensualidad AMPA de noviembre, 1.100 €, y varios de septiembre/octubre). Aquí Dashboard cuenta de menos y Análisis acierta.

**Propuesta**
- [x] Una única función `cobradoDe(pago)` usada por Dashboard, Pagos, Análisis y resumen AMPA. Regla sugerida: agrupar por `ID_FACTURA`; si algún pago del grupo trae TOTAL_RECIBIDO, el cobrado del grupo es la suma de esos valores; si ninguno lo trae, usar TOTAL_ESPERADO. Así no se duplican los agrupados y no se pierden los sueltos. Desglose por línea con la misma función (hoy usa IMPORTE, que ignora descuentos).
- [ ] Opcional: al registrar un pago PAGADO, rellenar siempre TOTAL_RECIBIDO.
- Decisión de Samy pendiente: confirmar que la regla anterior refleja el dinero realmente cobrado.

---

## 2026-12-10 (mediodía) · chat WordPress

**Pruebas del Apps Script nuevo (formulario de campus de Escaleritas)**
- [x] **Teléfono: FALLA.** (corregido en Code, ver entrada «noche, 2»; falta redesplegar y reprobar) Con `+34 600 000 000` (con espacios) la celda TELEFONO_TUTOR1 queda como `#ERROR!`: Sheets lo interpreta como fórmula. Con `600000000` queda bien. El plugin envía el texto tal cual; el formato de texto `@` no está evitando el error en el alta (o el despliegue no lo aplica). Para el chat de Code: revisar `nuevaPreinscripcion` (p. ej. escribir con `setNumberFormat('@')` ANTES del `setValues`, o anteponer apóstrofo al valor).
- [x] Deduplicación: el mismo alumno + email + actividad enviado dos veces no crea fila nueva (DUPLICADO).
- [x] Mismo alumno con otra actividad (Semana 1 en vez de Campus completo): entra como fila nueva.
- [ ] Columna de actividades en la app: no comprobada desde WordPress (sin acceso a la app); pendiente de ver por Samy.
- Filas de prueba borradas de la hoja. Respuestas de prueba de Jetpack nuevas: 7415, 7416, 7417.

---

## 2026-12-10 (noche) · chat Code

**Hecho**
- Leídas las notas del chat WordPress. Todo el repo usa ya la implementación única RPAbr (`index.html`, `reservar.html`, `inscripcion.html`); la app dejó de usar la `P6Ns`.
- **ACTIVIDADES (varias opciones separadas por coma):** la hoja PREINSCRIPCIONES tiene la columna `ACTIVIDADES`, pero la app leía `ACTIVIDAD_INTERES`, que no existe, y mostraba «—». Ahora lee `ACTIVIDADES` (con respaldo al nombre antiguo), la preinscripción manual escribe `ACTIVIDADES` y, al confirmar, se prueba cada opción de la lista para sugerir la actividad.
- **Teléfono/NIF/IBAN como texto:** `nuevaPreinscripcion` hacía `appendRow` sin formato de texto; ahora fuerza formato `@` en las columnas de texto antes de escribir, como el resto de altas. (También se corrigió el formato `@STRING@` por `@`, el de texto plano real.)
- **Deduplicación:** antes comparaba solo nombre de pila + email, así que un hermano con el mismo nombre o el mismo alumno en otra actividad se descartaba. Ahora compara nombre + apellidos + email + centro + actividades.
- **Copia obsoleta del plugin:** eliminado `sm-academia-inscripciones.php` (v1.2.0) del repo; el plugin real es el de WordPress.
- Corregido un desfase de 46 min al leer horas (registro horario, sesiones) y arreglada la lectura de horas con formato texto.

**Para el chat WordPress**
- [ ] Nada obligatorio. El contrato del `doPost` no cambia (`NUEVA_PREINSCRIPCION` / `NUEVA_INSCRIPCION`). La dedup ahora es más permisiva: un mismo alumno con distinta actividad o centro ya no cuenta como `DUPLICADO`.

**Pendiente (Samy)**
- [x] Redesplegar el Apps Script (Implementar → Administrar implementaciones → lápiz → Nueva versión) para que apliquen la dedup nueva, el texto en teléfonos y NIF, y los cambios de horas ya subidos. (hecho por Samy el 10/12; falta probar con una preinscripción real)

---

## 2026-12-10 (noche) · chat WordPress

**Hecho**
- Ruido en OBSERVACIONES corregido en el plugin (v1.4.0): Jetpack manda cada campo dos veces y ahora se queda una sola copia; socio AMPA y observaciones se reservan antes de montar NOTAS. Verificado con una prueba de Escaleritas con Observaciones vacía: OBSERVACIONES llega vacía y el resto de columnas bien. Fila de prueba borrada de la hoja.
- Queda sin efecto el aviso anterior para Code sobre el resumen en OBSERVACIONES.

**Pendiente en WordPress**
- [ ] Borrar a mano las respuestas de prueba de Jetpack (7399–7404, 7406, 7409, 7412, 7413, 7414).

---

## 2026-12-10 (tarde) · chat WordPress

**Hecho**
- Campus de Navidad (Escaleritas y Cuevas Torres): ya llegan a PREINSCRIPCIONES con el centro correcto. La inscripción real del 23/11 no llegó porque entonces seguía activa la copia antigua del plugin.
- Los dos formularios de campus se rehicieron con el formato actual de Jetpack (los desplegables no se mostraban y se perdían modalidad/socio/recogida). Ahora piden las mismas etiquetas que el resto: nombre y apellidos del alumno, fecha de nacimiento, curso, enfermedades/alergias, observaciones, tutor 1 (nombre, apellidos, relación, NIF, teléfono, email) y consentimientos (datos, salud, imagen).
- Modalidad y recogidas van en una casilla múltiple «Actividades de interés»: la columna ACTIVIDADES queda como `Campus Navidad — Semana 1 (4 días), Acogida temprana …`.
- Plugin v1.4.0: respaldo automático. Cualquier página nueva con slug `inscripcion-*`, `preinscripcion-*` o `campus-*` se envía sola (centro, línea y actividad deducidos del slug). `sm_gas_paginas_fijas()` sigue mandando para los slugs ya definidos. No hace falta tocar el plugin para una actividad nueva.
- Pruebas end-to-end en ambos campus; las filas de prueba están borradas de la hoja.

**Para el chat de Code**
- [x] (resuelto en plugin, ver entrada de la noche) Cuando OBSERVACIONES llega vacía, el plugin rellena OBSERVACIONES con un resumen de todos los campos del formulario (incluye datos personales duplicados). Si la columna se usa para algo, conviene saberlo; lo revisamos en el plugin si estorba.
- [ ] ACTIVIDADES ahora puede traer varias opciones separadas por coma (modalidad + recogidas). Revisar si la app las interpreta.
- [ ] Sigue pendiente lo de la sesión de la mañana (teléfono como texto, deduplicación solo por nombre de pila + email, copia obsoleta v1.2.0 en la raíz).

**Pendiente en WordPress**
- [ ] Borrar a mano las respuestas de prueba de Jetpack (7399–7404, 7406, 7409, 7412, 7413).
- [x] Inscripción real del 23/11 (Campus Navidad Cuevas Torres): Samy confirma que ya está inscrita por otra vía; no se añade a la hoja.

---

## 2026-12-10 · chat WordPress

**Hecho**
- Plugin unificado: queda una sola copia, v1.3.0 (carpeta `smacademiainscripciones`), activa. La v1.1.0 (carpeta `sm-academia-inscripciones`, URL antigua) se desactivó y se eliminó.
- `SM_GAS_URL` del plugin activo = URL única de la implementación RPAbr; envía la acción `NUEVA_PREINSCRIPCION`.
- Atlántida: la página pasó a `inscripcion-ceip-atlantida` y el plugin seguía con el slug antiguo; se añadió el nuevo en `sm_gas_paginas()` (el antiguo se mantiene).
- Pruebas end-to-end desde formularios reales: Escaleritas → PREINSC-001 y PREINSC-003, Atlántida → PREINSC-002 (centro ATLÁNTIDA). Las tres eran de prueba y ya están borradas de la hoja.

**Observaciones para el chat de Code** (no se ha tocado nada del GAS)
- [x] **HTTP 400 en la respuesta del GAS — resuelto en el plugin (WordPress), el GAS no hacía nada mal.** La implementación responde con un 302 a una URL que solo admite GET; el plugin volvía a enviar el POST ahí y recibía un 400, aunque la fila ya se había guardado. Ahora `sm_gas_enviar()` envía el POST una vez (`redirection => 0`) y lee la respuesta con un GET a la cabecera `Location`. Probado con la respuesta de Jetpack 7402: fila PREINSC-003 y sin correo de aviso. Los avisos vuelven a distinguir `OK`, `DUPLICADO` y error real. Nada que hacer en Code.
- [x] **Teléfono.** `TELEFONO_TUTOR1` llega como `+34 600000000` (con espacio) y Sheets lo interpreta como fórmula → `#ERROR!`. Con `+34600000000` se guardó como `34600000000` (sin `+`). Guardar teléfono, NIF y similares como texto (formato de columna texto o prefijo `'`).
- [x] **Deduplicación.** El `Code.gs` del repo deduplica por nombre de alumno + email (comentario: «la hoja no tiene columna LINEA»); en las notas de WordPress del 23/11 figuraba «alumno + email + línea». Confirmar cuál es la versión desplegada. Aviso: solo compara el nombre de pila del alumno, no los apellidos.
- [x] **Copia obsoleta del plugin en el repo.** `sm-academia-inscripciones.php` (v1.2.0, acción `NUEVA_INSCRIPCION`) no es el que corre en la web (v1.3.0). Marcarlo como obsoleto o eliminarlo para que nadie lo suba por error.

**Pendiente en WordPress**
- [x] Filas de prueba PREINSC-001/002/003 borradas de la hoja PREINSCRIPCIONES (10/12, a petición de Samy; la siguiente inscripción real será PREINSC-001).
- [ ] Borrar respuestas de prueba en Jetpack (7399, 7400, 7401, 7402).
- [ ] Decidir qué hacer con la inscripción real del 23/11 (Campus Navidad Cuevas Torres) que no llegó a la hoja.
