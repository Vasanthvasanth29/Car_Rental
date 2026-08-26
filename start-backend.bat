@echo off
title Car Rental - Backend Server
echo ============================================
echo  Starting Car Rental Backend (Port 5000)
echo ============================================
echo.

:: Add Node.js to PATH for this session
set "PATH=R:\Software\pgadmin4(feb)\nodeintern;%PATH%"

:: Start PostgreSQL database server
echo [1/2] Starting PostgreSQL database...
start "PostgreSQL" "R:\PostgreSQL\18\bin\postgres.exe" -D "r:\GIINTERNSHIP\admin_car (3)\pgdata" -p 5432
timeout /t 2 /nobreak >nul

:: Start backend server
echo [2/2] Starting Express backend on http://127.0.0.1:5000 ...
cd /d "r:\GIINTERNSHIP\admin_car (3)\admin_car (1)\admin_car\server"
npm run dev

pause
