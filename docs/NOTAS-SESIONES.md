# Notas de sesiones entre chats (WordPress ↔ Code)

Registro compartido para que los dos chats de Claude se pasen el estado sin que Samy tenga que hacer de mensajero.
Es un repositorio público: **no se escriben aquí datos personales de alumnos o familias, contraseñas ni claves.**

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

## 2026-12-10 · chat WordPress

**Hecho**
- Plugin unificado: queda una sola copia, v1.3.0 (carpeta `smacademiainscripciones`), activa. La v1.1.0 (carpeta `sm-academia-inscripciones`, URL antigua) se desactivó y se eliminó.
- `SM_GAS_URL` del plugin activo = URL única de la implementación RPAbr; envía la acción `NUEVA_PREINSCRIPCION`.
- Atlántida: la página pasó a `inscripcion-ceip-atlantida` y el plugin seguía con el slug antiguo; se añadió el nuevo en `sm_gas_paginas()` (el antiguo se mantiene).
- Pruebas end-to-end desde formularios reales: Escaleritas → fila PREINSC-001, Atlántida → fila PREINSC-002 (centro ATLÁNTIDA). Ambas son de prueba y hay que borrarlas.

**Observaciones para el chat de Code** (no se ha tocado nada del GAS)
- [ ] **HTTP 400 en la respuesta del GAS.** En las 3 pruebas el plugin recibió «HTTP 400» y mandó el correo «Preinscripción web no guardada en SMApp360», aunque en 2 de ellas la fila sí se escribió. Un duplicado también acaba en el mismo aviso. Resultado: los avisos no distinguen entre «guardada», «duplicado» y «fallo real». Mirar qué devuelve exactamente `doPost` tras el 302 de la implementación nueva (¿devuelve el JSON con `ContentService`?).
- [ ] **Teléfono.** `TELEFONO_TUTOR1` llega como `+34 600000000` (con espacio) y Sheets lo interpreta como fórmula → `#ERROR!`. Con `+34600000000` se guardó como `34600000000` (sin `+`). Guardar teléfono, NIF y similares como texto (formato de columna texto o prefijo `'`).
- [ ] **Deduplicación.** El `Code.gs` del repo deduplica por nombre de alumno + email (comentario: «la hoja no tiene columna LINEA»); en las notas de WordPress del 23/11 figuraba «alumno + email + línea». Confirmar cuál es la versión desplegada. Aviso: solo compara el nombre de pila del alumno, no los apellidos.
- [ ] **Copia obsoleta del plugin en el repo.** `sm-academia-inscripciones.php` (v1.2.0, acción `NUEVA_INSCRIPCION`) no es el que corre en la web (v1.3.0). Marcarlo como obsoleto o eliminarlo para que nadie lo suba por error.

**Pendiente en WordPress**
- [ ] Dejar de enviar el aviso de error cuando la respuesta sea `duplicate:true` o `ok:true` tras redirección (depende de lo que se decida con el punto del HTTP 400).
- [ ] Borrar respuestas de prueba en Jetpack (7399, 7400, 7401).
- [ ] Decidir qué hacer con la inscripción real del 23/11 (Campus Navidad Cuevas Torres) que no llegó a la hoja.
