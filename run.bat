@echo off
rem -------------------------------------------------
rem  NoteSphere – launch both backend and frontend
rem -------------------------------------------------

rem ---- Backend -------------------------------------------------
rem Set Java 17 (adjust if needed)
set "JAVA_HOME=%~dp0jdk17"
set "PATH=%~dp0jdk17\bin;%PATH%"

start "Backend" cmd /k "cd /d "%~dp0backend" && call mvnw.cmd spring-boot:run"

rem ---- Frontend ------------------------------------------------
start "Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"

rem Keep this window open for reference
pause
