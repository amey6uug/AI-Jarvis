# Certificate Generation Script for Jarvis Next Gen Orchestrator (PowerShell)
# Generates CA, server certificate, and client template certificate
#
# Usage: .\certs-gen.ps1

Write-Host "🔐 Generating Jarvis Orchestrator Certificates..." -ForegroundColor Cyan
Write-Host ""

# Configuration
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$KeysDir = Join-Path $ScriptDir "..\orchestrator-v2\config\keys"
$DaysValid = 365
$CASubject = "/C=US/ST=Local/L=Local/O=Jarvis/CN=Jarvis Root CA"
$ServerSubject = "/C=US/ST=Local/L=Local/O=Jarvis/CN=localhost"
$ClientSubject = "/C=US/ST=Local/L=Local/O=Jarvis/CN=test-device"

# Create keys directory
if (!(Test-Path $KeysDir)) {
    New-Item -ItemType Directory -Path $KeysDir -Force | Out-Null
}

Set-Location $KeysDir

# Clean up old certificates
Write-Host "🧹 Cleaning old certificates..." -ForegroundColor Yellow
Remove-Item ca.key, ca.crt, ca.srl, server.key, server.crt, server.csr, client-template.key, client-template.crt, client-template.csr -ErrorAction SilentlyContinue
Write-Host ""

# 1. Generate CA (Certificate Authority)
Write-Host "📜 Step 1/4: Generating CA private key..." -ForegroundColor Green
& openssl genrsa -out ca.key 4096 2>&1 | Out-Null
Write-Host "✅ CA private key created: ca.key" -ForegroundColor Green
Write-Host ""

Write-Host "📜 Step 2/4: Generating CA certificate..." -ForegroundColor Green
& openssl req -new -x509 -days $DaysValid -key ca.key -out ca.crt -subj $CASubject 2>&1 | Out-Null
Write-Host "✅ CA certificate created: ca.crt" -ForegroundColor Green
Write-Host ""

# 2. Generate Server Certificate
Write-Host "📜 Step 3/4: Generating server certificate..." -ForegroundColor Green
& openssl genrsa -out server.key 2048 2>&1 | Out-Null
& openssl req -new -key server.key -out server.csr -subj $ServerSubject 2>&1 | Out-Null

# Create server extensions file for SAN (Subject Alternative Names)
$ServerExtContent = @"
subjectAltName = @alt_names
extendedKeyUsage = serverAuth

[alt_names]
DNS.1 = localhost
DNS.2 = *.local
IP.1 = 127.0.0.1
IP.2 = 192.168.1.1
IP.3 = 10.0.0.1
IP.4 = 172.16.0.1
"@

$ServerExtContent | Out-File -FilePath "server-ext.cnf" -Encoding ASCII

& openssl x509 -req -in server.csr -CA ca.crt -CAkey ca.key -CAcreateserial -out server.crt -days $DaysValid -extfile server-ext.cnf 2>&1 | Out-Null

Remove-Item server.csr, server-ext.cnf -ErrorAction SilentlyContinue
Write-Host "✅ Server certificate created: server.crt, server.key" -ForegroundColor Green
Write-Host ""

# 3. Generate Client Template Certificate (optional - for testing)
Write-Host "📜 Step 4/4: Generating client template certificate..." -ForegroundColor Green
& openssl genrsa -out client-template.key 2048 2>&1 | Out-Null
& openssl req -new -key client-template.key -out client-template.csr -subj $ClientSubject 2>&1 | Out-Null
& openssl x509 -req -in client-template.csr -CA ca.crt -CAkey ca.key -CAcreateserial -out client-template.crt -days $DaysValid 2>&1 | Out-Null
Remove-Item client-template.csr -ErrorAction SilentlyContinue
Write-Host "✅ Client template created: client-template.crt, client-template.key" -ForegroundColor Green
Write-Host ""

# 4. Extract and display server certificate fingerprint
Write-Host "🔍 Extracting server certificate fingerprint..." -ForegroundColor Cyan
$FingerprintOutput = & openssl x509 -in server.crt -noout -fingerprint -sha256 2>&1
$Fingerprint = ($FingerprintOutput -replace 'SHA256 Fingerprint=', 'sha256:') -replace ' ', '' -replace ':', ''
$Fingerprint = "sha256:" + $Fingerprint

Write-Host ""
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Cyan
Write-Host "✨ Certificate Generation Complete!" -ForegroundColor Green
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Cyan
Write-Host ""
Write-Host "📋 Generated Files:" -ForegroundColor Yellow
Write-Host "   CA:     ca.crt, ca.key"
Write-Host "   Server: server.crt, server.key"
Write-Host "   Client: client-template.crt, client-template.key"
Write-Host ""
Write-Host "🔑 SERVER CERTIFICATE FINGERPRINT (for Android pinning):" -ForegroundColor Yellow
Write-Host ""
Write-Host "   $Fingerprint" -ForegroundColor Magenta
Write-Host ""
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Cyan
Write-Host ""
Write-Host "⚠️  IMPORTANT:" -ForegroundColor Red
Write-Host "   1. Copy the fingerprint above to your Android app code"
Write-Host "   2. Keep ca.key and server.key SECURE and PRIVATE"
Write-Host "   3. Never commit keys to version control"
Write-Host "   4. For production, generate certificates on each deployment"
Write-Host ""
Write-Host "📝 Next Steps:" -ForegroundColor Yellow
Write-Host "   1. cd ..\orchestrator-v2"
Write-Host "   2. npm install"
Write-Host "   3. npm start"
Write-Host "   4. Generate pairing QR: curl -X POST https://localhost:8443/api/pairing/qr -k"
Write-Host ""

# Save fingerprint to file for easy reference
$Fingerprint | Out-File -FilePath "server-fingerprint.txt" -Encoding ASCII
Write-Host "💾 Fingerprint saved to: server-fingerprint.txt" -ForegroundColor Green
Write-Host ""
