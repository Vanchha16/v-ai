@echo off
cd /d "%~dp0"
if not exist .venv (
  echo Run check.bat first.
  pause
  exit /b 1
)
.venv\Scripts\python -m robot run
pause
