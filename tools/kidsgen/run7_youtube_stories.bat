@echo off
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
cd /d "%~dp0"
python fetch_av.py batch --sources sources_stories.json
echo.
echo ===== DONE =====
pause
