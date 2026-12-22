@echo off
setlocal
cd /d "%~dp0"
title Moment Seoul - Mobile demo
echo Starting Moment Seoul mobile demo on http://127.0.0.1:3000/
echo Keep this window open while using the site. Press Ctrl+C to stop.
call npm.cmd run dev -- --host 127.0.0.1
echo.
pause
