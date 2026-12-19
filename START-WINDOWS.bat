@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist backend\.env (
  echo Evvel SETUP-WINDOWS.bat faylini ise salin ve backend\.env faylini doldurun.
  pause
  exit /b 1
)
start "Ayn's Butik Backend" cmd /k "cd /d "%~dp0backend" && npm start"
start "Ayn's Butik Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"
echo Backend ve frontend ucun ayrica terminal pencereleri acildi.
echo Brauzerde http://localhost:5173 unvanini acin.
pause
