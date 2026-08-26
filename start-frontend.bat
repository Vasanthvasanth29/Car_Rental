@echo off
title Car Rental - Frontend (Vite)
echo ============================================
echo  Starting Car Rental Frontend (Port 3000)
echo ============================================
echo.

:: Add Node.js to PATH for this session
set "PATH=R:\Software\pgadmin4(feb)\nodeintern;%PATH%"

:: Start frontend dev server
cd /d "r:\GIINTERNSHIP\admin_car (3)\admin_car (1)\admin_car\client"
echo Starting Vite dev server on http://127.0.0.1:3000 ...
npm run dev

pause
