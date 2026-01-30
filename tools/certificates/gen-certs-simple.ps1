# Simple Certificate Generation (No Emoji)
$ErrorActionPreference = "Stop"
$env:PATH = "C:\Program Files\Git\usr\bin;$env:PATH"

Write-Host "Generating Jarvis Orchestrator Certificates..."

$KeysDir = Join-Path $PSScriptRoot "..\orchestrator-v2\config\keys"
New-Item -ItemType Directory -Path $KeysDir -Force | Out-Null
Set-Location $KeysDir

# Clean old certs
Remove-Item ca.*, server.*, client-template.* -ErrorAction SilentlyContinue

Write-Host "Step 1/4: Generating CA..."
openssl genrsa -out ca.key 4096 2>$null
openssl req -new -x509 -days 365 -key ca.key -out ca.crt -subj "/C=US/ST=Local/L=Local/O=Jarvis/CN=Jarvis Root CA" 2>$null

Write-Host "Step 2/4: Generating server certificate..."
openssl genrsa -out server.key 2048 2>$null
openssl req -new -key server.key -out server.csr -subj "/C=US/ST=Local/L=Local/O=Jarvis/CN=localhost" 2>$null

@"
subjectAltName = @alt_names
extendedKeyUsage = serverAuth

[alt_names]
DNS.1 = localhost
IP.1 = 127.0.0.1
IP.2 = 192.168.1.1
"@ | Out-File -FilePath "server-ext.cnf" -Encoding ASCII

openssl x509 -req -in server.csr -CA ca.crt -CAkey ca.key -CAcreateserial -out server.crt -days 365 -extfile server-ext.cnf 2>$null
Remove-Item server.csr, server-ext.cnf

Write-Host "Step 3/4: Generating client template..."
openssl genrsa -out client-template.key 2048 2>$null
openssl req -new -key client-template.key -out client-template.csr -subj "/C=US/ST=Local/L=Local/O=Jarvis/CN=test-device" 2>$null
openssl x509 -req -in client-template.csr -CA ca.crt -CAkey ca.key -CAcreateserial -out client-template.crt -days 365 2>$null
Remove-Item client-template.csr

Write-Host "Step 4/4: Extracting fingerprint..."
$fp = openssl x509 -in server.crt -noout -fingerprint -sha256 2>$null
$fp = $fp -replace 'SHA256 Fingerprint=', '' -replace ':', ''
$fp = "sha256:$fp"
$fp | Out-File -FilePath "server-fingerprint.txt" -Encoding ASCII

Write-Host ""
Write-Host "SUCCESS! Certificates generated in: $KeysDir"
Write-Host ""
Write-Host "Files created:"
Write-Host "  ca.crt, ca.key"
Write-Host "  server.crt, server.key"
Write-Host "  client-template.crt, client-template.key"
Write-Host ""
Write-Host "Server fingerprint: $fp"
Write-Host ""
