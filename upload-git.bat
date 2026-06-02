@echo off
REM ============================================
REM AI Resume Analyzer - GitHub Upload Script
REM ============================================

setlocal enabledelayedexpansion

echo.
echo ============================================
echo   AI Resume Analyzer - GitHub Upload
echo ============================================
echo.

REM Check if Git is installed
git --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ ERROR: Git is not installed!
    echo.
    echo Download Git from: https://git-scm.com/download/win
    echo Install and restart this script.
    echo.
    pause
    exit /b 1
)

echo ✅ Git found
echo.

REM Check if already a git repo
if exist ".git" (
    echo ✅ Git repository already initialized
) else (
    echo 📦 Initializing Git repository...
    git init
    if %errorlevel% neq 0 (
        echo ❌ Failed to initialize git
        pause
        exit /b 1
    )
    git config user.name "AI Resume Analyzer"
    git config user.email "resume-analyzer@example.com"
    echo ✅ Git initialized
)

echo.
echo 📝 Staging all files...
git add .
if %errorlevel% neq 0 (
    echo ❌ Failed to stage files
    pause
    exit /b 1
)
echo ✅ Files staged

echo.
echo 💾 Creating first commit...
git commit -m "Initial commit: AI Resume Analyzer - Full-stack project with React, Express, Python NLP"
if %errorlevel% neq 0 (
    echo ❌ Failed to create commit
    echo (This might be normal if repository already has commits)
)
echo ✅ Commit created

echo.
echo ============================================
echo   NEXT STEPS:
echo ============================================
echo.
echo 1. Go to: https://github.com/new
echo.
echo 2. Create repository with name: ai-resume-analyzer
echo    (Or any name you prefer)
echo.
echo 3. Copy the repository URL (https://github.com/YOUR_USERNAME/ai-resume-analyzer.git)
echo.
echo 4. Run this command in PowerShell:
echo    git remote add origin https://github.com/YOUR_USERNAME/ai-resume-analyzer.git
echo    git branch -M main
echo    git push -u origin main
echo.
echo ============================================
echo.
echo 📋 Or run the PowerShell script for full automation!
echo.
pause
