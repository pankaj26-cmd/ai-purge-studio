@echo off
title AI Purge & Anti-SynthID Studio
cls
echo ===================================================================
echo            AI Purge & Anti-SynthID Studio - Launcher
echo    Remove C2PA Manifests, IPTC AI Tags & SynthID Watermarks
echo ===================================================================
echo.
echo [*] Checking Python environment...

set "PYTHON_EXE=python"
%PYTHON_EXE% --version >nul 2>&1
if errorlevel 1 (
    for /d %%D in ("%LOCALAPPDATA%\Python\pythoncore-*") do (
        if exist "%%D\python.exe" set "PYTHON_EXE=%%D\python.exe"
    )
)
if "%PYTHON_EXE%"=="python" (
    if exist "%LOCALAPPDATA%\Python\bin\python.exe" set "PYTHON_EXE=%LOCALAPPDATA%\Python\bin\python.exe"
)

"%PYTHON_EXE%" --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python is not installed or not found.
    echo Please install Python 3.10+ and try again.
    pause
    exit /b 1
)

echo [*] Using Python: %PYTHON_EXE%
echo [*] Starting local server with Android Mobile support...
echo [*] PC Browser: http://localhost:5000
echo [*] Android App: Open the link shown below on your phone to Install!
echo.
start "" http://localhost:5000
"%PYTHON_EXE%" server.py
pause
