rem Start both backend and frontend services in separate windows

rem Run backend
start "Backend" cmd /c "cd /d %~dp0backend && call run.bat"

rem Run frontend
start "Frontend" cmd /c "cd /d %~dp0frontend && call run-frontend.bat"
