@echo off
rem DooL dot studio: double-click to start. The browser opens by itself. Close this window (or Ctrl+C) to stop.
rem Keep this file ASCII-only with CRLF line endings: cmd.exe misreads UTF-8 text after chcp 65001.
chcp 65001 >nul
cd /d "%~dp0..\.."
where node >nul 2>nul || (echo Node.js is not installed. Install it from https://nodejs.org and try again. & pause & exit /b 1)
node tools\dot-studio\server.cjs
pause
