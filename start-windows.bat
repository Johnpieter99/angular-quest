@echo off
setlocal
cd /d "%~dp0"
title Angular Quest Pro
echo ==============================================
echo  Angular Quest Pro - aplikasi belajar lokal
echo ==============================================
echo.
echo Menyiapkan server lokal di http://localhost:5173
echo Browser akan terbuka otomatis setelah server siap.
echo Biarkan jendela ini terbuka selama belajar.
echo Tutup jendela ini untuk berhenti.
echo.
set AQ_OPEN=1
where py >nul 2>nul
if %errorlevel%==0 (
  py -3 server.py
  goto :done
)
where python >nul 2>nul
if %errorlevel%==0 (
  python server.py
  goto :done
)
echo Python belum ditemukan di Windows ini.
echo Aplikasi tetap dibuka sebagai tamu di browser,
echo tetapi akun/progress tersimpan di server lokal
echo membutuhkan Python 3 dari python.org.
echo Setelah Python terpasang, double-click file ini lagi.
echo.
start "" "%~dp0index.html"
pause
:done
endlocal
