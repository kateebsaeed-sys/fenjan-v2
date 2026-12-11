@echo off
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
cd /d "%~dp0"
python fetch_open_media.py stories --max 40
echo.
echo ===== DONE =====
pause
