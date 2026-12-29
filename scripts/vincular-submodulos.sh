#!/usr/bin/env bash
# Bash: Vincula los 7 repositorios independientes oficiales como Git Submodules en submodulos/grupo-X
set -euo pipefail

declare -A REPOS=(
  ["submodulos/grupo-1"]="https://github.com/Carolay28/tutorias-academicas-epn.git"
  ["submodulos/grupo-2"]="https://github.com/ricardeinzz/Grupo2-Laboratorios-Salas.git"
  ["submodulos/grupo-3"]="https://github.com/DAM12CODS/Prestamo-de-Equipos-Audiovisuales.git"
  ["submodulos/grupo-4"]="https://github.com/jairdavid06/SGA-EPN-Grupo4.git"
  ["submodulos/grupo-5"]="https://github.com/venuzBG/sistema_turnos_secretaria.git"
  ["submodulos/grupo-6"]="https://github.com/Joe-575/epn-iccd512-grupo6-canchas.git"
  ["submodulos/grupo-7"]="https://github.com/KineticBlaze23/citas_bienestar_estudiantil_G7.git"
)

for carpeta in $(printf "%s\n" "${!REPOS[@]}" | sort); do
  if [ -d "$carpeta" ] && [ -n "$(ls -A "$carpeta" 2>/dev/null)" ]; then
    echo "[OMITIDO] $carpeta ya existe."
  else
    echo "[VINCULANDO] $carpeta <- ${REPOS[$carpeta]}"
    git submodule add "${REPOS[$carpeta]}" "$carpeta"
  fi
done

git submodule update --init --recursive
echo "Submódulos sincronizados correctamente."
