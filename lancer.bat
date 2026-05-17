@echo off
title Amen Bank - AI Insight Portal
color 0A

echo.
echo  ================================================
echo    Amen Bank - AI Insight Portal
echo    Demarrage en cours...
echo  ================================================
echo.

:: Demarrer le backend dans une nouvelle fenetre
echo  [1/3] Demarrage du Backend (FastAPI)...
start "Backend - FastAPI" cmd /k "cd /d "%~dp0backend" && call venv\Scripts\activate.bat && uvicorn main:app --host 127.0.0.1 --port 8000"

:: Attendre 3 secondes que le backend demarre
timeout /t 3 /nobreak >nul

:: Demarrer le frontend dans une nouvelle fenetre
echo  [2/3] Demarrage du Frontend (React)...
start "Frontend - React" cmd /k "cd /d "%~dp0client" && npm run dev"

:: Attendre 4 secondes que le frontend demarre
timeout /t 4 /nobreak >nul

:: Ouvrir le navigateur automatiquement
echo  [3/3] Ouverture du navigateur...
start "" "http://localhost:5173"

echo.
echo  ================================================
echo    Site accessible sur : http://localhost:5173
echo    API accessible sur  : http://localhost:8000
echo  ================================================
echo.
echo  Ferme cette fenetre pour arreter le lancement.
echo  (Les fenetres Backend et Frontend restent ouvertes)
echo.
pause
