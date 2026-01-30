@echo off
echo ========================================
echo   Jarvis Agent - Service Installer
echo ========================================
echo.
echo This will install Jarvis Agent as a Windows Service
echo that starts automatically at boot.
echo.
pause

PowerShell -NoProfile -ExecutionPolicy Bypass -Command "& '%~dp0install-service.ps1'"

pause
