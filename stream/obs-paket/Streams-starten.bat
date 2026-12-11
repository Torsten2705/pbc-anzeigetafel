@echo off
rem PBC Gelnhausen: alle Tisch-Streams starten (ein OBS-Fenster je Tisch)
rem Aufruf: Streams-starten.bat        -> Tische 1 bis 3
rem         Streams-starten.bat 2      -> nur Tische 1 und 2
set "ANZ=%~1"
if "%ANZ%"=="" set "ANZ=3"
set "OBSDIR=%ProgramFiles%\obs-studio\bin\64bit"
if not exist "%OBSDIR%\obs64.exe" (
  echo OBS Studio wurde nicht gefunden. Bitte zuerst installieren: https://obsproject.com
  pause
  exit /b 1
)
for /L %%N in (1,1,%ANZ%) do (
  echo Starte Tisch %%N ...
  start "" /D "%OBSDIR%" obs64.exe --multi --disable-shutdown-check --profile "Tisch %%N" --collection "Tisch %%N" --startstreaming
  timeout /t 8 /nobreak >nul
)
echo Alle Streams gestartet. Dieses Fenster schliesst sich gleich.
timeout /t 5 >nul
