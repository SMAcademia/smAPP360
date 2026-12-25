# Instrucciones para los agentes (SMApp360 / SM Academia)

Este repositorio es **público**. Lo que se escriba aquí (archivos, commits, ramas, pull requests, issues, comentarios) queda visible para cualquiera y en el historial para siempre.

## Prohibido escribir en el repositorio
Nunca incluyas, ni siquiera "de ejemplo" o "solo en una nota":
- Nombres o apellidos de alumnos, familias, monitores/as, entrenadores o personas de preinscripciones.
- IBAN, números de cuenta, números de Bizum, tarjetas.
- Teléfonos, correos personales, direcciones postales, DNI/NIE/NIF de personas.
- Contraseñas, claves de API, tokens, secretos, ID de implementación privados.
- Importes ligados a una persona identificable.

Cómo referirse a una persona o dato: usa el **ID interno** (alumno 30, PAGOS 191, PREINSC-003, ID_MONITOR 1098) o expresiones neutras («una monitora», «una familia»). Lo mismo en mensajes de commit y descripciones de PR.

## Dónde van los datos sensibles
- **Datos de cobro y del emisor de facturas** (IBAN, Bizum, NIF, nombre y domicilio fiscal, correo del director): hoja `CONFIG` de la hoja de cálculo (claves `COM_IBAN`, `COM_IBAN_AMPA`, `COM_BIZUM`, `EMISOR_NIF`, `EMISOR_NOMBRE`, `EMISOR_DOMICILIO`, `EMAIL_DIRECTOR`) o, si faltan, propiedades del script de Apps Script. La app los recibe en la carga de administración. No se escriben en `index.html`, `Code.gs` ni notas.
- **Claves y credenciales**: secretos de GitHub o propiedades del script. Nunca en el código ni en el chat.
- **Nada de datos reales en el código, ni como ejemplo, datos de prueba o planes de migración con listas de personas**: usa IDs y lee los nombres de los datos cargados (`DB.*`). Los correos de ejemplo van con dominios como `ejemplo.com`.
- **Datos de personas**: solo en la hoja de cálculo y en Drive (sin enlace público).

## Antes de subir
1. Repasa el diff buscando datos personales o bancarios. El flujo `Datos personales` de GitHub Actions avisa si detecta IBAN, teléfonos, DNI/NIE/CIF, correos o tokens en líneas nuevas (es un apoyo, no sustituye tu revisión).
2. Si detectas que se ha publicado algo así, **avisa al propietario de inmediato** y no lo repitas en el chat, en commits ni en notas.

## Normas de trabajo
- **Puente con Notion.** Al empezar cada sesión, lee en Notion la página «Centro de trabajo SM (Claude)»: reglas, datos confirmados y tareas Pendientes con Para = Code. Al terminar, anota el Resultado, cambia el Estado y crea tareas para WordPress o Samy si les toca algo. No copies su contenido al repositorio.
- Se trabaja y se sube en `main`. No crear PR si no se pide.
- Antes de subir cambios que toquen el arranque, el login o la carga de datos: probar el acceso con rol ADMIN, MONITOR y AMPA, y avisar al propietario.
- El chat de WordPress y el de la app comparten `docs/NOTAS-SESIONES.md` (la regla de arriba también aplica ahí).
