$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $projectRoot

$url = 'http://127.0.0.1:1420/'

Write-Host "Starting Fenjingdashi developer web mode from $projectRoot" -ForegroundColor Cyan
Write-Host "Opening $url" -ForegroundColor DarkGray

Start-Process $url
& npm.cmd run dev -- --host 127.0.0.1 --port 1420
