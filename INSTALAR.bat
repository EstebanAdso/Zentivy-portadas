@echo off
chcp 65001 >nul
cd /d "%~dp0"

rem Instalacion en un clic: prepara la app con ventana grafica (sin consola) y,
rem si eso no se puede usar en este equipo, cae al build clasico por consola.
powershell -NoProfile -ExecutionPolicy Bypass -Command "$e=$null; [void][System.Management.Automation.Language.Parser]::ParseFile('%~dp0installer\preparar.ps1',[ref]$null,[ref]$e); if ($e.Count) { exit 9 }" >nul 2>&1
if errorlevel 1 goto consola

start "" powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0installer\preparar.ps1"
exit

:consola
echo.
echo   El preparador con ventana no se pudo usar. Sigo por consola.
echo.
call "%~dp0scripts\build.bat"
