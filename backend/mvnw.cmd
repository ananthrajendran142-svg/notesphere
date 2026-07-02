@echo off
title Maven Wrapper Fallback
where mvn >nul 2>nul
if %errorlevel% equ 0 (
    mvn %*
) else (
    if exist maven_home\apache-maven-3.9.6\bin\mvn.cmd (
        maven_home\apache-maven-3.9.6\bin\mvn.cmd %*
    ) else (
        echo [INFO] Maven was not found on your system PATH.
        echo Downloading local Apache Maven binaries...
        powershell -Command "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; Invoke-WebRequest -Uri 'https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/3.9.6/apache-maven-3.9.6-bin.zip' -OutFile 'maven.zip'"
        echo Extracting Maven archive...
        powershell -Command "Expand-Archive -Path 'maven.zip' -DestinationPath 'maven_home' -Force"
        if exist maven.zip del maven.zip
        echo [SUCCESS] Local Maven configured.
        maven_home\apache-maven-3.9.6\bin\mvn.cmd %*
    )
)
