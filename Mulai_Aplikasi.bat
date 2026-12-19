@echo off
title Studio Task Hub
cd /d "%~dp0"
echo Membuka Studio Task Hub di browser...
start "" "http://localhost:8080"
python -m http.server 8080
pause
