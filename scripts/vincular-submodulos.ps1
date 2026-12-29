# PowerShell: Vincula los 7 repositorios independientes oficiales como Git Submodules en submodulos/grupo-X
$ErrorActionPreference = "Stop"

$submodulos = @(
  @{ Carpeta = "submodulos/grupo-1"; Repo = "https://github.com/Carolay28/tutorias-academicas-epn.git" },
  @{ Carpeta = "submodulos/grupo-2"; Repo = "https://github.com/ricardeinzz/Grupo2-Laboratorios-Salas.git" },
  @{ Carpeta = "submodulos/grupo-3"; Repo = "https://github.com/DAM12CODS/Prestamo-de-Equipos-Audiovisuales.git" },
  @{ Carpeta = "submodulos/grupo-4"; Repo = "https://github.com/jairdavid06/SGA-EPN-Grupo4.git" },
  @{ Carpeta = "submodulos/grupo-5"; Repo = "https://github.com/venuzBG/sistema_turnos_secretaria.git" },
  @{ Carpeta = "submodulos/grupo-6"; Repo = "https://github.com/Joe-575/epn-iccd512-grupo6-canchas.git" },
  @{ Carpeta = "submodulos/grupo-7"; Repo = "https://github.com/KineticBlaze23/citas_bienestar_estudiantil_G7.git" }
)

foreach ($m in $submodulos) {
  if (Test-Path $m.Carpeta) {
    Write-Host "[OMITIDO] $($m.Carpeta) ya existe." -ForegroundColor Yellow
  } else {
    Write-Host "[VINCULANDO] $($m.Carpeta) <- $($m.Repo)" -ForegroundColor Cyan
    git submodule add $m.Repo $m.Carpeta
  }
}

git submodule update --init --recursive
Write-Host "`nSubmódulos sincronizados correctamente." -ForegroundColor Green
