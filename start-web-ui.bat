@echo off
chcp 65001 > nul
title Ollama AI Studio
echo ==============================================================
echo       Ollama AI Studio - Serverless Web UI
echo ==============================================================
echo.
echo פותח את הממשק בדפדפן בכתובת http://localhost:3000 ...
echo לחץ Ctrl+C כדי לעצור בכל עת.
echo.
start http://localhost:3000
python -m http.server 3000
