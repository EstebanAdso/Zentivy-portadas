@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion
title Portadas Zentivy - build
cd /d "%~dp0.."
set "ROOT=%CD%"
set "WORK=%TEMP%\zentivy-portadas-build"

echo.
echo   Portadas Zentivy - build
echo   raiz:  %ROOT%
echo   temp:  %WORK%
echo.

set "PY="
where py >nul 2>nul && set "PY=py -3"
if not defined PY ( where python >nul 2>nul && set "PY=python" )
if not defined PY ( echo   [x] Python no esta en el PATH. & pause & exit /b 1 )

echo   [1/5] dependencias
set "PIPLOG=%TEMP%\zentivy-pip.log"
%PY% -m pip install -q --upgrade pip > "%PIPLOG%" 2>&1
%PY% -m pip install -q -r requirements.txt pyinstaller >> "%PIPLOG%" 2>&1 || (type "%PIPLOG%" & goto err)

rem PyInstaller no puede compilar si el codigo y la carpeta temporal estan en
rem unidades distintas, asi que primero se copia todo a una carpeta local.
echo   [2/5] copiando el proyecto a la carpeta temporal
if exist "%WORK%" rmdir /s /q "%WORK%"
mkdir "%WORK%\src" 2>nul
pushd "%ROOT%"
robocopy "." "%WORK%\src" /E /NFL /NDL /NJH /NJS /NP /XD __pycache__ dist build .git .venv venv /XF *.exe >nul
popd
if errorlevel 8 goto err

rem Las rutas de --add-data se resuelven respecto al --specpath, no al
rem directorio actual, asi que aqui van todas absolutas.
echo   [3/5] empaquetando la app
set "SRC=%WORK%\src"
pushd "%SRC%"
%PY% -m PyInstaller --noconfirm --onedir --windowed --noupx ^
  --name "Portadas Zentivy" ^
  --icon "%SRC%\assets\icono.ico" ^
  --add-data "%SRC%\fonts;fonts" ^
  --add-data "%SRC%\assets;assets" ^
  --exclude-module tkinter --exclude-module unittest --exclude-module pydoc --exclude-module PySide6.QtQml --exclude-module PySide6.QtQuick --exclude-module PySide6.QtQuickWidgets --exclude-module PySide6.QtMultimedia --exclude-module PySide6.QtWebEngineCore --exclude-module PySide6.QtSql --exclude-module PySide6.QtTest --exclude-module PySide6.QtDesigner --exclude-module PySide6.QtHelp --exclude-module PySide6.QtCharts ^
  --workpath "%WORK%\build" --distpath "%WORK%\dist" --specpath "%SRC%" ^
  "%SRC%\app.py"
popd
if not exist "%WORK%\dist\Portadas Zentivy\Portadas Zentivy.exe" goto err

if not exist "%ROOT%\dist" mkdir "%ROOT%\dist"

echo   [4/5] inno setup
set "ISCC="
for %%D in (
  "%ProgramFiles(x86)%\Inno Setup 6"
  "%ProgramFiles%\Inno Setup 6"
  "%LOCALAPPDATA%\Programs\Inno Setup 6"
) do if exist "%%~D\ISCC.exe" set "ISCC=%%~D\ISCC.exe"

if not defined ISCC (
  echo         Inno Setup no encontrado:  winget install -e --id JRSoftware.InnoSetup
  echo         Copio solo la carpeta de la app en dist\
  robocopy "%WORK%\dist\Portadas Zentivy" "%ROOT%\dist\Portadas Zentivy" /E /NFL /NDL /NJH /NJS /NP >nul
  rmdir /s /q "%WORK%" 2>nul
  echo.
  echo   Listo: dist\Portadas Zentivy\Portadas Zentivy.exe
  pause & exit /b 0
)

echo   [5/5] instalador
"%ISCC%" /Q "/DEXEDIR=%WORK%\dist\Portadas Zentivy" "/DSRCDIR=%SRC%" "/DOUTDIR=%ROOT%\dist" "%WORK%\src\installer\portadas.iss" || goto err
rmdir /s /q "%WORK%" 2>nul

echo.
echo   Listo:  dist\Instalar Portadas Zentivy.exe
echo.
pause
exit /b 0

:err
echo.
echo   [x] fallo el build
pause
exit /b 1
