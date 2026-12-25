#!/usr/bin/env bash
# Avisa si las lineas AÑADIDAS entre dos commits contienen patrones de datos personales o bancarios.
# Uso: scripts/comprobar-datos-personales.sh <commit_base> <commit_nuevo>
# Es un apoyo generico (no conoce nombres de personas): la revision del diff sigue siendo obligatoria.
set -u
BASE="${1:-HEAD~1}"; NEW="${2:-HEAD}"
if [ "$BASE" = "0000000000000000000000000000000000000000" ]; then BASE="$(git rev-list --max-parents=0 "$NEW" | tail -1)"; fi
PATRONES=(
  'ES[0-9]{2}( ?[0-9]{4}){5}'                              # IBAN espanol
  '(^|[^0-9.,])(\+34 ?)?[6-9][0-9]{2}[ .]?[0-9]{2}[ .]?[0-9]{2}[ .]?[0-9]{2}([^0-9]|$)'   # telefono
  '(^|[^A-Za-z0-9])[0-9]{8}[A-Z]([^A-Za-z0-9]|$)'          # DNI
  '(^|[^A-Za-z0-9])[XYZ][0-9]{7}[A-Z]([^A-Za-z0-9]|$)'     # NIE
  'gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AIza[A-Za-z0-9_-]{30,}|sk-[A-Za-z0-9_-]{20,}'  # tokens
)
# Valores de ejemplo permitidos (relleno de formularios y documentacion)
PERMITIDOS='600 000 000|600000000|12345678A|\+34 600'
FALLO=0
DIFF="$(git diff -U0 --no-color "$BASE" "$NEW" -- . ':(exclude)scripts/comprobar-datos-personales.sh' | grep -E '^\+[^+]' || true)"
for P in "${PATRONES[@]}"; do
  HITS="$(printf '%s\n' "$DIFF" | grep -E -e "$P" | grep -Ev -e "$PERMITIDOS" || true)"
  if [ -n "$HITS" ]; then
    echo "::warning::Posible dato personal o bancario en lineas nuevas (patron: ${P:0:30}...). Revisa el diff sin copiar el dato."
    printf '%s\n' "$HITS" | wc -l | sed 's/^/   lineas afectadas: /'
    FALLO=1
  fi
done
exit $FALLO
