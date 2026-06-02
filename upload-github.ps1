# ============================================
# AI Resume Analyzer - GitHub Upload Script (PowerShell)
# ============================================
# Usage: .\upload-github.ps1

param(
    [string]$RepoURL = "",
    [string]$UserName = "AI Resume Analyzer",
    [string]$UserEmail = "resume-analyzer@example.com"
)

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  AI Resume Analyzer - GitHub Upload" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

# Check if Git is installed
$gitCheck = git --version 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ ERROR: Git is not installed!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Download from: https://git-scm.com/download/win" -ForegroundColor Yellow
    Write-Host ""
    exit 1
}

Write-Host "✅ Git found: $gitCheck" -ForegroundColor Green
Write-Host ""

# Initialize Git if needed
if (-not (Test-Path ".git")) {
    Write-Host "📦 Initializing Git repository..." -ForegroundColor Cyan
    git init
    git config user.name $UserName
    git config user.email $UserEmail
    Write-Host "✅ Git initialized" -ForegroundColor Green
} else {
    Write-Host "✅ Git repository already initialized" -ForegroundColor Green
}

Write-Host ""
Write-Host "📝 Staging all files..." -ForegroundColor Cyan
git add .
Write-Host "✅ Files staged" -ForegroundColor Green

Write-Host ""
Write-Host "💾 Creating first commit..." -ForegroundColor Cyan
git commit -m "Initial commit: AI Resume Analyzer - Full-stack project

- React frontend with Vite
- Express.js backend with local JSON storage
- Python NLP analyzer using transformers
- Placement-ready project with comprehensive documentation"

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Commit created" -ForegroundColor Green
} else {
    Write-Host "⚠️  Commit creation (already has commits, this is normal)" -ForegroundColor Yellow
}

Write-Host ""

# If URL provided, push directly
if ($RepoURL) {
    Write-Host "🚀 Setting remote and pushing to GitHub..." -ForegroundColor Cyan
    git remote remove origin 2>$null
    git remote add origin $RepoURL
    git branch -M main
    git push -u origin main
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Successfully uploaded to GitHub!" -ForegroundColor Green
        Write-Host ""
        Write-Host "🎉 Your repo is live at: $RepoURL" -ForegroundColor Green
    } else {
        Write-Host "❌ Push failed - Check your credentials" -ForegroundColor Red
    }
} else {
    Write-Host "============================================" -ForegroundColor Cyan
    Write-Host "  NEXT STEPS:" -ForegroundColor Cyan
    Write-Host "============================================" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "1️⃣  Go to: https://github.com/new" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "2️⃣  Create repository named: ai-resume-analyzer" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "3️⃣  Copy the repository URL (like: https://github.com/YOUR_USERNAME/ai-resume-analyzer.git)" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "4️⃣  Run this command:" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "    .\upload-github.ps1 -RepoURL 'https://github.com/YOUR_USERNAME/ai-resume-analyzer.git'" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "    OR manually run:" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "    git remote add origin <YOUR_REPO_URL>" -ForegroundColor Cyan
    Write-Host "    git branch -M main" -ForegroundColor Cyan
    Write-Host "    git push -u origin main" -ForegroundColor Cyan
    Write-Host ""
}

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
