@echo off
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
cd /d "%~dp0"
python fetch_open_media.py web --batch
echo.
echo ===== DONE =====
pause
