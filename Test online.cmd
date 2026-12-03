@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is needed. Install the LTS version from https://nodejs.org
  echo then double-click this file again.
  pause
  exit /b 1
)
title Local test server
echo Starting a local test server. Open http://localhost:8787 in two browser windows.
echo Close this window to stop it.
start "" http://localhost:8787
node tools/engine/devserver.js 8787
pause
