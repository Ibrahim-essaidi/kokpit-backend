#!/usr/bin/env bash
# Hook Stop : lance le linter à la fin de chaque réponse de Claude.
# Si le lint échoue, le hook bloque l'arrêt (exit 2) et renvoie les erreurs à Claude pour qu'il les corrige.

input=$(cat)

# Claude est déjà relancé par ce hook : on le laisse s'arrêter pour éviter une boucle infinie.
if echo "$input" | grep -q '"stop_hook_active":[[:space:]]*true'; then
  exit 0
fi

cd "$CLAUDE_PROJECT_DIR" || exit 0

if ! output=$(pnpm lint 2>&1); then
  echo "Le lint a échoué, corrige ces erreurs :" >&2
  echo "$output" >&2
  exit 2
fi

exit 0
