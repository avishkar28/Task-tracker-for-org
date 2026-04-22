@echo off
REM Frontend Server Startup Script

cd /d "%~dp0frontend"
echo Starting Freelance Task Manager Frontend...
echo.
echo Frontend will open at: http://localhost:3000
echo Backend should be running on: http://localhost:5000
echo.
npm run dev
pause
