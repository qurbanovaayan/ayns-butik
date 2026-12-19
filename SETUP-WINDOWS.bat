@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist backend\.env copy backend\.env.example backend\.env >nul
if not exist frontend\.env copy frontend\.env.example frontend\.env >nul
echo [1/2] Backend paketleri yuklenir...
cd backend
call npm install
if errorlevel 1 goto error
cd ..\frontend
echo [2/2] Frontend paketleri yuklenir...
call npm install
if errorlevel 1 goto error
cd ..
echo.
echo Qurasdirma tamamlandi.
echo backend\.env faylinda Firebase service account yolu, project ID, JWT_SECRET ve admin melumatlarini doldurun.
echo frontend\.env faylinda VITE_API_URL=http://localhost:4000/api yazildigini yoxlayin.
pause
exit /b 0
:error
echo Qurasdirma xetasi. Node.js LTS ve internet baglantisini yoxlayin.
pause
exit /b 1
