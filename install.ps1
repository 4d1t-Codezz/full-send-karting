# Full Send Karting installer for Windows: downloads the latest release and installs it for the current user.
$ErrorActionPreference = 'Stop'
$repo = '4d1t-Codezz/full-send-karting'
$url = "https://github.com/$repo/releases/latest/download/Full-Send-Karting-Setup.exe"
$out = Join-Path $env:TEMP 'Full-Send-Karting-Setup.exe'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$ProgressPreference = 'SilentlyContinue'
Write-Host 'Downloading Full Send Karting...'
Invoke-WebRequest -Uri $url -OutFile $out -UseBasicParsing
Write-Host 'Installing...'
Start-Process -FilePath $out -ArgumentList '/S' -Wait
Remove-Item $out -ErrorAction SilentlyContinue
# an install that began as Houston Kart Sim (the old name) is upgraded in its old folder
$exe = 'full-send-karting', 'houston-kart-sim' | ForEach-Object { Join-Path $env:LOCALAPPDATA "Programs\$_\Full Send Karting.exe" } | Where-Object { Test-Path $_ } | Select-Object -First 1
if ($exe) { Start-Process $exe }
Write-Host 'Done. Full Send Karting is in your Start menu and on your desktop.'
