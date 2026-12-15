@echo off
rem Refresh the translation sources (i18n\*.ts) from the QML files and compile them into
rem Locales\*.qm, which SAO Utils loads automatically for its UI language.
rem Requires the Qt 5 tools lupdate and lrelease in PATH.
rem To add a language, add a "call :lang <file name> <Qt language code>" line below
rem (file names follow SAO Utils: zh, zh_TW, ja, ...).
setlocal
rem The Qt 6 tools if installed (anaconda's Qt 5 lupdate fails on these files); set QTBIN to use others.
if not defined QTBIN set "QTBIN=C:\Qt\6.10.1\mingw_64\bin"
if exist "%QTBIN%\lupdate.exe" set "PATH=%QTBIN%;%PATH%"
cd /d "%~dp0.."
if not exist Locales mkdir Locales

call :lang zh zh_CN
call :lang ja ja_JP
goto :eof

:lang
lupdate qml -extensions qml,js -source-language en -target-language %2 -no-obsolete -ts i18n\%1.ts
lrelease i18n\%1.ts -qm Locales\%1.qm
goto :eof
