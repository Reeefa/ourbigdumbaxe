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
title Upload to Cloudflare
node tools/web/set-name.js
echo Running the tests first...
node --test >nul 2>nul
if errorlevel 1 (
  echo Some tests failed, so nothing was uploaded. Double-click "Run tests.cmd" to see which.
  pause
  exit /b 1
)
echo Checking your Cloudflare sign-in...
call npx --yes wrangler@4 whoami 2>nul | find /i "logged in" >nul
if errorlevel 1 (
  echo A browser window will open. Sign in to Cloudflare and click Allow.
  call npx --yes wrangler@4 login
)
echo Uploading the game folder (settings in wrangler.jsonc)...
call npx --yes wrangler@4 deploy
if errorlevel 1 (
  echo.
  echo The upload didn't work. The message above says why.
  pause
  exit /b 1
)
echo.
echo Done. The new version is live within a minute.
pause
