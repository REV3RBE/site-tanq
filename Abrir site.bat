@echo off
rem Abre o site TANQ com o servidor local (necessario para o 3D funcionar)
start "" http://localhost:5520/
powershell -ExecutionPolicy Bypass -File "%~dp0servir.ps1"
