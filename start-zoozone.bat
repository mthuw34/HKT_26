@echo off
setlocal EnableExtensions
chcp 65001 >nul
title ZooZone - Khoi dong He thong Phong chong Lua dao

echo ============================================================
echo        KHOI DONG HE THONG ZOOZONE (FRONTEND + BACKEND)
echo ============================================================
echo.

:: Xac dinh thu muc chua ma nguon (package.json + backend\main.py)
cd /d "%~dp0"
if exist "package.json" if exist "backend\main.py" (
    set "APP_DIR=%CD%"
) else if exist "ZooZone-main\package.json" if exist "ZooZone-main\backend\main.py" (
    cd /d "%~dp0ZooZone-main"
    set "APP_DIR=%CD%"
) else if exist "ZooZone-main\ZooZone-main\package.json" if exist "ZooZone-main\ZooZone-main\backend\main.py" (
    cd /d "%~dp0ZooZone-main\ZooZone-main"
    set "APP_DIR=%CD%"
) else (
    echo [LOI] Khong tim thay ma nguon ZooZone ^(package.json va backend\main.py^)!
    echo Vui long dat file start-zoozone.bat o thu muc goc du an HKT_26 hoac ZooZone-main.
    echo.
    pause
    exit /b 1
)

set "BACKEND_DIR=%APP_DIR%\backend"
echo [1/6] Thu muc du an : %APP_DIR%

:: Kiem tra Node.js
where node >nul 2>nul
if errorlevel 1 (
    echo.
    echo [LOI] May tinh chua cai dat Node.js hoac chua them vao PATH!
    echo Vui long tai Node.js LTS tai: https://nodejs.org
    echo.
    pause
    exit /b 1
)
for /f "delims=" %%v in ('node -v') do set "NODE_VER=%%v"

:: Kiem tra Python
where python >nul 2>nul
if errorlevel 1 (
    echo.
    echo [LOI] May tinh chua cai dat Python hoac chua them vao PATH!
    echo Vui long tai Python tai: https://www.python.org/downloads/
    echo.
    pause
    exit /b 1
)
for /f "delims=" %%v in ('python --version') do set "PY_VER=%%v"
echo [2/6] Moi truong    : Node.js %NODE_VER% ^| %PY_VER%

:: Tu dong tao file .env neu chua co
if not exist "%APP_DIR%\.env" (
    if exist "%APP_DIR%\.env.example" (
        copy /y "%APP_DIR%\.env.example" "%APP_DIR%\.env" >nul
        echo       Da tao tu dong %APP_DIR%\.env
    )
)
if not exist "%BACKEND_DIR%\.env" (
    if exist "%BACKEND_DIR%\.env.example" (
        copy /y "%BACKEND_DIR%\.env.example" "%BACKEND_DIR%\.env" >nul
        echo       Da tao tu dong %BACKEND_DIR%\.env
    )
)

:: Tu dong cai dat thu vien Frontend neu chua co node_modules
if not exist "%APP_DIR%\node_modules\" (
    echo [3/6] Dang cai dat thu vien Frontend ^(npm install^)...
    call npm install
    if errorlevel 1 (
        echo [LOI] Cai dat thu vien Frontend that bai!
        pause
        exit /b 1
    )
) else (
    echo [3/6] Frontend      : node_modules da san sang.
)

:: Tu dong tao venv va cai dat thu vien Backend neu chua co
if not exist "%BACKEND_DIR%\venv\Scripts\python.exe" (
    echo [4/6] Dang tao moi truong ao Python va cai thu vien Backend...
    python -m venv "%BACKEND_DIR%\venv"
    if errorlevel 1 (
        echo [LOI] Khong the tao Python venv!
        pause
        exit /b 1
    )
    "%BACKEND_DIR%\venv\Scripts\python.exe" -m pip install -r "%BACKEND_DIR%\requirements.txt"
    if errorlevel 1 (
        echo [LOI] Cai dat thu vien Backend that bai!
        pause
        exit /b 1
    )
) else (
    echo [4/6] Backend       : Python venv da san sang.
)

:: Khoi chay Backend FastAPI (cong 8001) trong cua so rieng
echo [5/6] Dang khoi dong Backend FastAPI tai http://127.0.0.1:8001 ...
start "ZooZone Backend (Port 8001)" /D "%BACKEND_DIR%" cmd /k ""%BACKEND_DIR%\venv\Scripts\python.exe" -m uvicorn main:app --host 127.0.0.1 --port 8001"

:: Tu dong mo trinh duyet khi ca Backend (8001) va Frontend (5173) deu san sang
echo [6/6] Dang khoi dong Frontend Vite tai http://127.0.0.1:5173/ZooZone/ ...
echo       ^(Nhan Ctrl+C o cua so nay va dong cua so Backend de tat toan bo he thong^)
echo.

start "" /b powershell -NoProfile -WindowStyle Hidden -Command "for ($i=0; $i -lt 60; $i++) { Start-Sleep -Seconds 1; try { $c1 = New-Object System.Net.Sockets.TcpClient('127.0.0.1', 8001); $c1.Close(); $c2 = New-Object System.Net.Sockets.TcpClient('127.0.0.1', 5173); $c2.Close(); Start-Process 'http://127.0.0.1:5173/ZooZone/'; break } catch {} }"

call npm run dev -- --host 127.0.0.1 --port 5173

if errorlevel 1 (
    echo.
    echo [LOI] Frontend dung dot ngot. Kiem tra thong bao loi phia tren.
)
echo.
pause
