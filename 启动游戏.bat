@echo off
cd /d "%~dp0"
where python >nul 2>nul
if not errorlevel 1 (
    python serve.py
    goto :end
)
where py >nul 2>nul
if not errorlevel 1 (
    py -3 serve.py
    goto :end
)
echo Python 3 was not found on this computer.
echo.
echo Install it from https://www.python.org/downloads/  (tick "Add to PATH")
echo then double-click this file again.
echo.
pause
:end
