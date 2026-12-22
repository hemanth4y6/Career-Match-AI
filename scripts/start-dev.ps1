$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $root
$runner = Join-Path $PSScriptRoot 'run-dev-service.ps1'
$directory = Join-Path $env:LOCALAPPDATA 'CareerMatchAI\careermatch-ai\launcher'
$python = Join-Path $root 'ai-service\.venv\Scripts\python.exe'
$required = @($runner,$python,'backend\.env','backend\scripts\start-backend.js','frontend\node_modules\vite\bin\vite.js','ai-service\main.py')
foreach ($file in $required) {
  if (!(Test-Path -LiteralPath $file -PathType Leaf)) { throw "Missing $file. See README.md for setup instructions." }
}
Get-Command node.exe -ErrorAction Stop | Out-Null
$ports = [ordered]@{frontend=5173;backend=4000;ai=8000}
$busy = Get-NetTCPConnection -State Listen | Where-Object { $_.LocalPort -in @(5173,4000,8000) }
foreach ($listener in $busy) {
  $owner = Get-Process -Id $listener.OwningProcess -ErrorAction SilentlyContinue
  Write-Warning "Port $($listener.LocalPort) is held by $($owner.ProcessName) PID $($listener.OwningProcess)."
}
if ($busy) { throw 'Stop the existing services first. For this launcher use stop-dev.bat. No processes were terminated.' }
Push-Location backend
try {
  node scripts/prepare-local-pglite.js
  if ($LASTEXITCODE) { throw 'Check the database settings printed above.' }
  node -e "for(const d of Object.keys(require('./package.json').dependencies))require.resolve(d)"
  if ($LASTEXITCODE) { throw 'Install dependencies in backend with npm ci.' }
} finally { Pop-Location }
& $python -B -c "import importlib.util as u,sys; missing=[m for m in ('fastapi','uvicorn','fitz','docx','pytesseract','sentence_transformers') if not u.find_spec(m)]; sys.exit('Missing packages: '+str(missing) if missing else 0)"
if ($LASTEXITCODE) { throw 'Check ai-service\.venv and requirements.txt.' }
New-Item -ItemType Directory -Path $directory -Force | Out-Null
$env:CAREERMATCH_DEV_LOG_DIR = $directory
$env:CAREERMATCH_STOP_FILE = Join-Path $directory ([guid]::NewGuid().ToString() + '.stop')
$services = @{}
foreach ($name in $ports.Keys) {
  $arguments = '-NoProfile -ExecutionPolicy Bypass -File "' + $runner + '" -Name ' + $name
  $proc = Start-Process powershell.exe -PassThru -WindowStyle Normal -ArgumentList $arguments -WorkingDirectory $root
  $services[$name] = $proc
  $record = @{Id=$proc.Id;Started=$proc.StartTime.ToUniversalTime().Ticks.ToString();Name=$name;Root=$root;StopFile=$env:CAREERMATCH_STOP_FILE}
  $record | ConvertTo-Json -Compress | Set-Content -LiteralPath (Join-Path $directory "$name.json") -Encoding utf8
  Write-Host "Starting $name on port $($ports[$name])"
}
# Use Node's loopback HTTP client to avoid Windows PowerShell browser-engine prompts.
node scripts/check-dev.mjs
if ($LASTEXITCODE) {
  foreach ($name in $ports.Keys) {
    $log = Join-Path $directory "$name.log"
    if (Test-Path $log) { Get-Content -LiteralPath $log -Tail 10 }
  }
  throw "Health checks failed. See $directory and run stop-dev.bat before retrying."
}
foreach ($name in $ports.Keys) {
  if ($services[$name].HasExited) { throw "$name exited. See $directory\$name.log." }
}
Write-Host 'Open http://127.0.0.1:5173/ - use stop-dev.bat to shut down.' -ForegroundColor Green
