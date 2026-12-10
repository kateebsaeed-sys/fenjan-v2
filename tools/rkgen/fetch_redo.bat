@echo off
chcp 65001 >nul
cd /d "%~dp0\..\.."
python tools\rkgen\fetch_rk_images.py --redo club-man-utd,car-mclaren-f1,anime-aot,film-shawshank,yt-setindia
pause
