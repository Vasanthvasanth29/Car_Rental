@echo off
title Start PostgreSQL Service

:: Check if running as administrator
net session >nul 2>&1
if %errorLevel% == 0 (
    goto :StartService
) else (
    echo Requesting Administrator privileges...
    powershell -Command "Start-Process '%~f0' -Verb RunAs"
    exit /b
)

:StartService
echo ============================================
echo  Starting PostgreSQL Service
echo ============================================
echo.

net start postgresql-x64-18
if %errorLevel% == 0 (
    echo.
    echo [SUCCESS] PostgreSQL started successfully!
) else (
    echo.
    echo [INFO] PostgreSQL may already be running or failed to start.
)

echo.
echo Checking service status...
sc query postgresql-x64-18 | findstr "STATE"

echo.
echo ============================================
echo  Done! You can close this window.
echo ============================================
pause
