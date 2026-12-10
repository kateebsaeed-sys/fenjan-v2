@echo off
chcp 65001 >nul
cd /d "%~dp0\..\.."
rem الأعلام من ويكيميديا (بدون علامات مائية) + بوستر شوشانك من ويكيبيديا
python tools\rkgen\fetch_rk_images.py --redo flag-russia,flag-canada,flag-brazil-f,flag-australia,flag-india,flag-usa,flag-indonesia,flag-japan,flag-saudi,flag-oman,flag-uae,flag-kuwait,flag-bahrain,flag-algeria,flag-sudan,flag-libya,flag-egypt,film-shawshank
python tools\rkgen\build_rkdata.py
pause
