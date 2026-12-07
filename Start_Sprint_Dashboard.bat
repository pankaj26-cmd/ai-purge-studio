@echo off
title Sprint 14 & 15 Azure DevOps Live Dashboard
cd /d "%~dp0sprint_demo_dashboard"

echo =======================================================
echo   Starting Sprint 14 & 15 Live Demo Dashboard Server
echo   IndiCentral - Home Hub Team (Azure DevOps)
echo =======================================================
echo.
echo Running server on http://localhost:5050 ...
start "" http://localhost:5050
python server.py
pause

