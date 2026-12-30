@echo off
cd /d "%~dp0"
echo Starting the portfolio preview server...
echo Keep this window open while viewing the site.
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1"
echo.
echo The preview server has stopped.
pause
