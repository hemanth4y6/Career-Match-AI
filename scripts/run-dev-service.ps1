param([Parameter(Mandatory=$true)][ValidateSet('frontend','backend','ai')][string]$Name)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$Host.UI.RawUI.WindowTitle = "CareerMatch - $Name"
$log = Join-Path $env:CAREERMATCH_DEV_LOG_DIR "$Name.log"
Start-Transcript -Path $log -Force | Out-Null
try {
  switch ($Name) {
    'frontend' {
      Set-Location -LiteralPath (Join-Path $root 'frontend')
      node node_modules/vite/bin/vite.js --configLoader runner
    }
    'backend' {
      Set-Location -LiteralPath (Join-Path $root 'backend')
      node scripts/start-backend.js
    }
    'ai' {
      Set-Location -LiteralPath (Join-Path $root 'ai-service')
      & .\.venv\Scripts\python.exe -B -m uvicorn main:app --host 127.0.0.1 --port 8000
    }
  }
  if ($LASTEXITCODE -ne 0) { throw "$Name exited with code $LASTEXITCODE." }
} finally { Stop-Transcript | Out-Null }
