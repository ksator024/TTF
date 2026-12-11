@echo off
rem TTF Laptop-Setup: prueft Git, GitHub CLI, Node, pnpm, GitHub-Login und Zugriff.
rem Fehlendes wird nur nach Rueckfrage installiert (winget bzw. npm).
setlocal EnableExtensions
cd /d "%~dp0"

set "REPO=ksator024/TTF"
set "OWNER=ksator024"
set "PROJECT=2"

echo === TTF Setup ===
echo.

where winget >nul 2>&1 || (
  echo [FEHLT] winget - "App-Installer" aus dem Microsoft Store installieren, dann erneut starten.
  goto :fail
)

call :ensure git  Git.Git    "Git"        || goto :fail
call :ensure gh   GitHub.cli "GitHub CLI" || goto :fail

rem --- GitHub-Login inkl. Scope "project" (fuer das Board) ---
gh auth status -h github.com >nul 2>&1
if errorlevel 1 (
  echo GitHub-Login noetig - Browser oeffnet sich.
  gh auth login -h github.com -p https -w -s project || goto :fail
)
gh auth status -h github.com 2>&1 | findstr /c:"'project'" >nul
if errorlevel 1 (
  echo Scope "project" fehlt - wird ergaenzt, Browser oeffnet sich.
  gh auth refresh -h github.com -s project || goto :fail
)
gh auth setup-git >nul 2>&1
for /f "delims=" %%u in ('gh api user --jq .login') do echo [OK]    GitHub-Login als %%u

gh repo view %REPO% --json name >nul 2>&1
if errorlevel 1 (
  echo [WARN]  Kein Zugriff auf %REPO% - Einladung annehmen: https://github.com/%REPO%/invitations
) else (
  echo [OK]    Zugriff auf Repo %REPO%
)
gh project view %PROJECT% --owner %OWNER% >nul 2>&1
if errorlevel 1 (
  echo [WARN]  Kein Zugriff auf das Board - A muss dich im Projekt "TTF" hinzufuegen.
) else (
  echo [OK]    Zugriff auf Board
)

call :ensure node OpenJS.NodeJS.LTS "Node.js LTS" || goto :fail

rem --- pnpm (global per npm, wie in der CI) ---
where pnpm >nul 2>&1
if errorlevel 1 (
  echo [FEHLT] pnpm
  call :ask "pnpm global per npm installieren?" || goto :fail
  call npm install -g pnpm || goto :fail
  call :refreshpath
)
where pnpm >nul 2>&1 || (
  echo pnpm installiert, aber nicht im PATH - neues Terminal oeffnen und setup.cmd erneut starten.
  goto :fail
)
for /f "delims=" %%v in ('pnpm -v') do echo [OK]    pnpm %%v

rem --- Abhaengigkeiten, sobald das Projekt existiert ---
if exist package.json (
  echo.
  echo pnpm install ...
  call pnpm install || goto :fail
  echo [OK]    Abhaengigkeiten installiert
) else (
  echo [INFO]  Noch kein package.json - pnpm install entfaellt.
)

echo.
echo === Fertig ===
echo Weiter: Claude Desktop, Tab "Code", Worktree pro Session aktivieren. Board im Browser offen halten.
echo Board: https://github.com/users/%OWNER%/projects/%PROJECT%
goto :end

:fail
echo.
echo === Abgebrochen ===
endlocal & set "SETUP_RC=1"
goto :pause

:end
endlocal & set "SETUP_RC=0"

:pause
pause
exit /b %SETUP_RC%


rem ===== Unterprogramme =====

rem :ensure <befehl> <winget-id> "<anzeigename>"
:ensure
where %1 >nul 2>&1 && (
  echo [OK]    %~3
  exit /b 0
)
echo [FEHLT] %~3
call :ask "%~3 per winget installieren?" || exit /b 1
winget install -e --id %2 --accept-source-agreements --accept-package-agreements || exit /b 1
call :refreshpath
where %1 >nul 2>&1 || (
  echo %~3 installiert, aber nicht im PATH - neues Terminal oeffnen und setup.cmd erneut starten.
  exit /b 1
)
echo [OK]    %~3
exit /b 0

rem :ask "<frage>"  -> errorlevel 0 bei j/y
:ask
set "ANS="
set /p "ANS=%~1 [j/N] "
if /i "%ANS%"=="j" exit /b 0
if /i "%ANS%"=="y" exit /b 0
exit /b 1

rem PATH aus der Registry neu laden (nach Installationen)
:refreshpath
for /f "usebackq delims=" %%p in (`powershell -NoProfile -Command "[Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')"`) do set "PATH=%%p"
exit /b 0
