@echo off
REM MySQL Startup Script for Freelance Task Manager
REM This script starts MySQL without requiring admin privileges

setlocal enabledelayedexpansion

REM Find mysqld.exe
for /f "tokens=*" %%A in ('where mysqld.exe 2^>nul') do (
    set "MYSQLD_PATH=%%A"
    goto :found_mysqld
)

REM If not found in PATH, try common locations
if not exist "!MYSQLD_PATH!" (
    if exist "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqld.exe" (
        set "MYSQLD_PATH=C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqld.exe"
    ) else if exist "C:\Program Files (x86)\MySQL\MySQL Server 8.0\bin\mysqld.exe" (
        set "MYSQLD_PATH=C:\Program Files (x86)\MySQL\MySQL Server 8.0\bin\mysqld.exe"
    ) else if exist "C:\Program Files\MySQL Server 8.0\bin\mysqld.exe" (
        set "MYSQLD_PATH=C:\Program Files\MySQL Server 8.0\bin\mysqld.exe"
    )
)

:found_mysqld

if not exist "!MYSQLD_PATH!" (
    echo Error: MySQL server executable not found!
    echo Please ensure MySQL is installed and accessible.
    pause
    exit /b 1
)

echo Starting MySQL from: !MYSQLD_PATH!
"!MYSQLD_PATH!" --console

pause
