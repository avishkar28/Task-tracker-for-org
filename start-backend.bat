@echo off
REM Backend Server Startup Script

cd /d "%~dp0backend"
echo Starting Freelance Task Manager Backend...
echo.
echo Server will run on: http://localhost:5000
echo.
node index.js
pause
