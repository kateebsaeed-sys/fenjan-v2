@echo off
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
cd /d "%~dp0"
python kids_images.py --retry-failed
echo.
echo ===== DONE =====
pause
