@echo off
rem Abre o Archmind neste computador: sobe o sistema no Docker, abre a tela e liga os agentes do Estudio.
cd /d "%~dp0"
docker compose up -d --build
if errorlevel 1 (
  echo.
  echo O Docker nao respondeu. Abra o Docker Desktop, espere ele ligar e tente de novo.
  pause
  exit /b 1
)
start "" http://localhost:5173
node estudio\ligar.mjs
pause
