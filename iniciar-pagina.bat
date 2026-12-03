@echo off
cd /d "%~dp0"
start "" "http://localhost:4173"
node servidor-local.js
pause
