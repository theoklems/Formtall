@echo off
setlocal EnableExtensions DisableDelayedExpansion
title Formtall
pushd "%~dp0" || goto :folder_error
if not exist "dist\index.html" goto :missing

py -3 -I -c "import http.server, webbrowser" >nul 2>&1
if not errorlevel 1 (
    set "runner=py -3"
    goto :start
)
python -I -c "import http.server, webbrowser" >nul 2>&1
if not errorlevel 1 (
    set "runner=python"
    goto :start
)
echo Fant ikke Python 3. Installer Python fra https://www.python.org/downloads/
echo Lukk vinduet og start Formtall igjen etter installasjonen.
goto :failed

:start
echo Starter Formtall. La dette vinduet staa aapent mens du bruker nettsiden.
echo Lukk vinduet for aa stoppe serveren.
%runner% -I -c "import http.server as http, webbrowser, os; os.chdir('dist'); server=http.ThreadingHTTPServer(('127.0.0.1',8000),http.SimpleHTTPRequestHandler); url='http://localhost:8000/'; print(url,flush=True); webbrowser.open(url); server.serve_forever()"
if not errorlevel 1 goto :done
echo.
echo Kunne ikke starte serveren, eller den ble stoppet.
echo Hvis Formtall allerede er i gang, aapne http://localhost:8000/ i nettleseren.
goto :failed

:missing
echo Finner ikke dist\index.html. Pakk ut hele ZIP-filen foer du starter Formtall.
:failed
popd
pause
exit /b 1

:folder_error
echo Finner ikke prosjektmappen. Pakk ut hele ZIP-filen og proev igjen.
pause
exit /b 1

:done
popd
exit /b 0
