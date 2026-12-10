@echo off
chcp 65001 >nul
cd /d "%~dp0\..\.."
python -m pip install --quiet ddgs pillow requests
python tools\rkgen\fetch_rk_images.py %*
pause
