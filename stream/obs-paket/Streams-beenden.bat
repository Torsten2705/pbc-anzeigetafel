@echo off
rem PBC Gelnhausen: alle Tisch-Streams beenden (schliesst alle OBS-Fenster)
taskkill /IM obs64.exe >nul 2>&1
timeout /t 5 /nobreak >nul
tasklist /FI "IMAGENAME eq obs64.exe" | find /I "obs64.exe" >nul && taskkill /F /IM obs64.exe >nul 2>&1
echo Alle Streams beendet.
timeout /t 3 >nul
