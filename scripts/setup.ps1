# Jarvis Next Gen AI - Setup Script
# Run this script to set up the entire project

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Jarvis Next Gen AI - Setup Script   " -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check prerequisites
Write-Host "Checking prerequisites..." -ForegroundColor Yellow

# Check Node.js
try {
    $nodeVersion = node --version
    Write-Host "✓ Node.js found: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ Node.js not found. Please install Node.js 18+ from https://nodejs.org/" -ForegroundColor Red
    exit 1
}

# Check Python
try {
    $pythonVersion = python --version
    Write-Host "✓ Python found: $pythonVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ Python not found. Please install Python 3.9+ from https://python.org/" -ForegroundColor Red
    exit 1
}

Write-Host ""

# Setup Orchestrator
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Setting up Orchestrator..." -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

Set-Location orchestrator

if (Test-Path "node_modules") {
    Write-Host "Node modules already installed, skipping..." -ForegroundColor Yellow
} else {
    Write-Host "Installing Node.js dependencies..." -ForegroundColor Yellow
    npm install
}

if (-not (Test-Path "config/config.json")) {
    Write-Host "Creating config.json from example..." -ForegroundColor Yellow
    Copy-Item "config/config.example.json" "config/config.json"
    Write-Host "✓ config/config.json created" -ForegroundColor Green
    Write-Host "  ⚠️  Please edit config/config.json to add your OpenAI API key (optional)" -ForegroundColor Yellow
} else {
    Write-Host "✓ config.json already exists" -ForegroundColor Green
}

# Create logs directory
if (-not (Test-Path "logs")) {
    New-Item -ItemType Directory -Path "logs" | Out-Null
    Write-Host "✓ logs directory created" -ForegroundColor Green
}

Set-Location ..

Write-Host ""

# Setup Agent
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Setting up Agent..." -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

Set-Location agent

# Create virtual environment
if (Test-Path "venv") {
    Write-Host "Virtual environment already exists, skipping..." -ForegroundColor Yellow
} else {
    Write-Host "Creating Python virtual environment..." -ForegroundColor Yellow
    python -m venv venv
    Write-Host "✓ Virtual environment created" -ForegroundColor Green
}

# Activate virtual environment
Write-Host "Activating virtual environment..." -ForegroundColor Yellow
& "venv\Scripts\Activate.ps1"

# Install dependencies
Write-Host "Installing Python dependencies..." -ForegroundColor Yellow
pip install -r requirements.txt

if (-not (Test-Path "config.yaml")) {
    Write-Host "Creating config.yaml from example..." -ForegroundColor Yellow
    Copy-Item "config.example.yaml" "config.yaml"
    Write-Host "✓ config.yaml created" -ForegroundColor Green
    Write-Host "  ⚠️  You MUST edit config.yaml to add your device token" -ForegroundColor Yellow
} else {
    Write-Host "✓ config.yaml already exists" -ForegroundColor Green
}

# Create logs directory
if (-not (Test-Path "logs")) {
    New-Item -ItemType Directory -Path "logs" | Out-Null
    Write-Host "✓ logs directory created" -ForegroundColor Green
}

Set-Location ..

Write-Host ""

# Generate device token
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Generating Device Token..." -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

Set-Location orchestrator

Write-Host "Generating token for device 'my-laptop'..." -ForegroundColor Yellow
node scripts/generate-token.js my-laptop

Set-Location ..

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Setup Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next Steps:" -ForegroundColor Yellow
Write-Host "1. Copy the device token above and paste it in:" -ForegroundColor White
Write-Host "   agent\config.yaml (device.token field)" -ForegroundColor Cyan
Write-Host ""
Write-Host "2. Start the orchestrator:" -ForegroundColor White
Write-Host "   cd orchestrator" -ForegroundColor Cyan
Write-Host "   npm start" -ForegroundColor Cyan
Write-Host ""
Write-Host "3. In a new terminal, start the agent:" -ForegroundColor White
Write-Host "   cd agent" -ForegroundColor Cyan
Write-Host "   venv\Scripts\Activate.ps1" -ForegroundColor Cyan
Write-Host "   python src\main.py" -ForegroundColor Cyan
Write-Host ""
Write-Host "4. In a new terminal, generate a user token:" -ForegroundColor White
Write-Host "   cd orchestrator" -ForegroundColor Cyan
Write-Host "   `$env:MODE='user'" -ForegroundColor Cyan
Write-Host "   node scripts\generate-token.js my-user" -ForegroundColor Cyan
Write-Host ""
Write-Host "5. Open browser to: http://localhost:3000" -ForegroundColor White
Write-Host "   Enter the user token when prompted" -ForegroundColor Cyan
Write-Host ""
Write-Host "📖 Documentation:" -ForegroundColor Yellow
Write-Host "   - Quick Start: docs\QUICK_START.md" -ForegroundColor Cyan
Write-Host "   - Security: docs\SECURITY.md" -ForegroundColor Cyan
Write-Host "   - Commands: docs\COMMANDS.md" -ForegroundColor Cyan
Write-Host ""
Write-Host "Happy automating! 🤖" -ForegroundColor Green
