$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot/backend"
docker compose --env-file .env.pfa -f compose.pfa.yml up -d --wait
if ($LASTEXITCODE) { throw "Démarrer Docker Desktop puis réessayer." }
function Start-LuxeServer($port,$exe,$arguments,$directory) {
    if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) {
        Write-Host "Port $port déjà utilisé, processus conservé."
        return
    }
    Start-Process -FilePath $exe -ArgumentList $arguments -WorkingDirectory $directory -WindowStyle Hidden -RedirectStandardOutput "$PSScriptRoot/.pfa-backup/$port.log" -RedirectStandardError "$PSScriptRoot/.pfa-backup/$port.err"
}
Start-LuxeServer 8001 "$PSScriptRoot/backend/venv/Scripts/python.exe" '-m uvicorn main:app --host 127.0.0.1 --port 8001' "$PSScriptRoot/backend"
Start-LuxeServer 3000 (Get-Command node.exe).Source 'node_modules/next/dist/bin/next dev -H 127.0.0.1 -p 3000' "$PSScriptRoot/frontend"
Write-Host 'http://localhost:3000 | http://127.0.0.1:8001/docs | http://127.0.0.1:56333/dashboard'
