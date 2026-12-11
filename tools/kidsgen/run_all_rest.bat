@echo off
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
cd /d "%~dp0"
start "Fenjan - stories" cmd /k python fetch_open_media.py stories --max 40
timeout /t 5 >nul
start "Fenjan - web images" cmd /k python fetch_open_media.py web --batch
timeout /t 5 >nul
start "Fenjan - ChatGPT images" cmd /k python kids_images.py
