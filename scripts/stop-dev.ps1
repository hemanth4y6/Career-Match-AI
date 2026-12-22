$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$runner = Join-Path $PSScriptRoot 'run-dev-service.ps1'
$directory = Join-Path $env:LOCALAPPDATA 'CareerMatchAI\careermatch-ai\launcher'
$failed = $false
foreach ($name in 'backend','frontend','ai') {
  $file = Join-Path $directory "$name.json"
  if (!(Test-Path -LiteralPath $file)) { Write-Host "$name has no launcher record."; continue }
  try {
    $entry = Get-Content -LiteralPath $file -Raw | ConvertFrom-Json
    $proc = Get-Process -Id ([int]$entry.Id) -ErrorAction SilentlyContinue
    if ($proc) {
      $command = (Get-CimInstance Win32_Process -Filter "ProcessId=$($proc.Id)").CommandLine
      if ($entry.Root -ne $root -or $entry.Name -ne $name -or
          $proc.ProcessName -ne 'powershell' -or $proc.StartTime.ToUniversalTime().Ticks.ToString() -ne $entry.Started -or
          !$command.Contains($runner) -or !$command.TrimEnd().EndsWith("-Name $name")) {
        throw "Launcher identity mismatch for $name. Left it running."
      }
      if ($name -eq 'backend') {
        if ((Split-Path -Parent $entry.StopFile) -ne $directory -or $entry.StopFile -notmatch '\\[a-f0-9-]{36}\.stop$') {
          throw 'Invalid shutdown marker path.'
        }
        # Retain a handle so Windows PowerShell can read status after the process exits.
        $null = $proc.Handle
        New-Item -ItemType File -Path $entry.StopFile -Force | Out-Null
        if (!$proc.WaitForExit(30000)) { throw 'Backend did not finish closing. Check the backend terminal.' }
        if ($null -ne $proc.ExitCode -and $proc.ExitCode -ne 0) { throw 'The backend reported a shutdown error. Inspect backend.log.' }
        Push-Location (Join-Path $root 'backend')
        try {
          node --input-type=module -e "import 'dotenv/config'; import {existsSync} from 'node:fs'; import {resolvePgliteDataDir} from './src/database-lock.js'; if ((process.env.DB_MODE || 'pglite').toLowerCase() === 'pglite' && existsSync(resolvePgliteDataDir()+'.lock')) process.exit(1)"
          if ($LASTEXITCODE) { throw 'Database lock still present or could not be checked. Inspect backend.log.' }
        } finally { Pop-Location }
        Remove-Item -LiteralPath $entry.StopFile
      } else {
        & taskkill.exe /PID $proc.Id /T /F | Out-Null
        if ($LASTEXITCODE -ne 0 -and !$proc.HasExited) { throw "Unable to stop $name." }
      }
    }
    Remove-Item -LiteralPath $file
    Write-Host "$name stopped."
  } catch {
    $failed = $true
    Write-Warning $_.Exception.Message
  }
}
if ($failed) { exit 1 }
