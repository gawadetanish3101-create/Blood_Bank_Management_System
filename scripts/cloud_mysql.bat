@echo off
title LifeLine Hub - Cloud MySQL (Filess.io)
echo =========================================================
echo   Connecting to Cloud MySQL (lifeline_bloodbank_pathmother)
echo   Host: rnmv8j.h.filess.io:3306
echo =========================================================
echo.
echo Paste your Filess.io DB password below (Right-Click + Enter):
echo.
"C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -h rnmv8j.h.filess.io -P 3306 -u lifeline_bloodbank_pathmother -p lifeline_bloodbank_pathmother
if errorlevel 1 (
    echo.
    echo Connection closed or failed. Press any key to exit...
    pause >nul
)
