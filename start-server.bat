@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 20.6 or newer first. & pause & exit /b 1)

if not exist server\.env (
  copy server\.env.example server\.env >nul
  echo Fill in DATABASE_URL and JWT_SECRET, save, close Notepad.
  start /wait notepad server\.env
)
if not exist client\.env copy client\.env.example client\.env >nul

cd server
call npm install || goto :failed
call npm run build || goto :failed
start "LifeSync API" cmd /k node --env-file=.env src/index.js

cd ..\client
call npm install || goto :failed
start "LifeSync Web" cmd /k npm run dev

timeout /t 6 >nul
start http://localhost:5173
exit /b 0

:failed
echo Setup failed. Read the error above.
pause
exit /b 1
