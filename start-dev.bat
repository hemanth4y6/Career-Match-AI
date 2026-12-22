@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start-dev.ps1"
if errorlevel 1 (
  echo Startup failed. See the message above.
  if /i "%~1" neq "--no-pause" pause
  exit /b 1
)
exit /b 0
