@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Instaliraj Node.js 22 ili 24 sa https://nodejs.org/ pa ponovo pokreni ovaj fajl.
  pause
  exit /b 1
)
echo Svilajnac - trazim adresu racunara na kucnoj mrezi...
powershell.exe -NoProfile -Command "$ips=@(Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up' } | ForEach-Object { $_.IPv4Address.IPAddress } | Where-Object { $_ -match '^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)' }); if(!$ips.Count){Write-Host 'Nema kucne mreze. Povezi racunar na Wi-Fi ili kabl.';exit 1}; $i=0; if($ips.Count -gt 1){for($j=0;$j -lt $ips.Count;$j++){Write-Host ($j+1) $ips[$j]}; $i=[int](Read-Host 'Broj kucne mreze')-1;if($i -lt 0 -or $i -ge $ips.Count){exit 1}}; node.exe ./server.cjs $ips[$i];exit $LASTEXITCODE"
if errorlevel 1 pause
