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
title Build offline file
node tools/web/set-name.js
node tools/engine/bundle.js
echo.
pause
