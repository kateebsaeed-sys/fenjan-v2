@echo off
chcp 65001 >nul
winget install -e --id Gyan.FFmpeg --accept-source-agreements --accept-package-agreements
echo.
echo ===== DONE =====
pause
