$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $projectRoot

$cargoBin = Join-Path $env:USERPROFILE '.cargo\bin'
if (Test-Path $cargoBin) {
  $pathParts = $env:Path -split ';'
  if ($pathParts -notcontains $cargoBin) {
    $env:Path = "$cargoBin;$env:Path"
  }
}

$env:TAURI_DEV_HOST = '127.0.0.1'

Write-Host "Starting Fenjingdashi from $projectRoot" -ForegroundColor Cyan
Write-Host 'TAURI_DEV_HOST=127.0.0.1' -ForegroundColor DarkGray

& npm.cmd run tauri dev
