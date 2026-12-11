@echo off
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
cd /d "%~dp0"
python -m pip install -r requirements.txt
python -m playwright install chromium
echo.
echo ffmpeg (optional, for mp3): winget install Gyan.FFmpeg
pause
