$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $projectRoot

Write-Host "Starting Fenjingdashi web preview from $projectRoot" -ForegroundColor Cyan
Write-Host 'Open http://127.0.0.1:1420/ in your browser' -ForegroundColor DarkGray

& npm.cmd run dev -- --host 127.0.0.1 --port 1420
