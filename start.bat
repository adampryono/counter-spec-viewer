@echo off
cd /d "%~dp0"
set PATH=C:\Program Files\nodejs;%PATH%
start "" ".\node_modules\electron\dist\electron.exe" .
