@echo off
title NoteSphere Packager
echo ==============================================
echo        NoteSphere Workspace Packager
echo ==============================================
echo.
echo Packaging NoteSphere files into notesphere.zip...
echo Path: C:\Users\S Y TRISHANTH SAI\.gemini\antigravity\scratch\notesphere.zip
echo.

powershell -Command "Compress-Archive -Path 'C:\Users\S Y TRISHANTH SAI\.gemini\antigravity\scratch\notesphere' -DestinationPath 'C:\Users\S Y TRISHANTH SAI\.gemini\antigravity\scratch\notesphere.zip' -Force"

if %errorlevel% equ 0 (
    echo [SUCCESS] Package created successfully!
) else (
    echo [ERROR] Packaging failed.
)
echo ==============================================
pause
