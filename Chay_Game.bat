@echo off
chcp 65001 >nul
title Boba Sort ASMR - Dev Server
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo [LOI] Chua cai Node.js. Tai tai https://nodejs.org roi chay lai.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Dang cai dat thu vien lan dau, vui long cho...
  call npm install
  if errorlevel 1 (
    echo [LOI] npm install that bai.
    pause
    exit /b 1
  )
)

echo Dang mo game tai http://localhost:5173 ...
start "" http://localhost:5173
call npm run dev
pause
