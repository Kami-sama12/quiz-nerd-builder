@echo off
title Quiz-WebApp + ngrok
cd /d "%~dp0"

echo Stopping old processes...
taskkill /f /im python.exe >nul 2>&1

echo Starting server on port 8000...
start /min "Quiz Server" python server.py 8000
timeout /t 2 /nobreak >nul

echo.
echo ==============================================================
echo  Your public ngrok URL will appear below in a moment.
echo  Keep this window open to keep the tunnel active.
echo  Press Ctrl+C to stop everything.
echo ==============================================================
echo.
ngrok http 8000

echo.
echo Tunnel closed.
pause
