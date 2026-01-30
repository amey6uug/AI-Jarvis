#!/usr/bin/env bash
#
# Certificate Generation Script for Jarvis Next Gen Orchestrator
# Generates CA, server certificate, and client template certificate
#
# Usage: ./certs-gen.sh

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
KEYS_DIR="../orchestrator-v2/config/keys"
cd "$SCRIPT_DIR"

# Create keys directory
mkdir -p "$KEYS_DIR"
cd "$KEYS_DIR"

echo "🔐 Generating Jarvis Orchestrator Certificates..."
echo ""

# Configuration
CA_SUBJECT="/C=US/ST=Local/L=Local/O=Jarvis/CN=Jarvis Root CA"
SERVER_SUBJECT="/C=US/ST=Local/L=Local/O=Jarvis/CN=localhost"
DAYS_VALID=365

# Clean up old certificates
echo "🧹 Cleaning old certificates..."
rm -f ca.key ca.crt ca.srl
rm -f server.key server.crt server.csr
rm -f client-template.key client-template.crt client-template.csr
echo ""

# 1. Generate CA (Certificate Authority)
echo "📜 Step 1/4: Generating CA private key..."
openssl genrsa -out ca.key 4096
echo "✅ CA private key created: ca.key"
echo ""

echo "📜 Step 2/4: Generating CA certificate..."
openssl req -new -x509 -days $DAYS_VALID -key ca.key -out ca.crt -subj "$CA_SUBJECT"
echo "✅ CA certificate created: ca.crt"
echo ""

# 2. Generate Server Certificate
echo "📜 Step 3/4: Generating server certificate..."
openssl genrsa -out server.key 2048
openssl req -new -key server.key -out server.csr -subj "$SERVER_SUBJECT"

# Create server extensions file for SAN (Subject Alternative Names)
cat > server-ext.cnf <<EOF
subjectAltName = @alt_names
extendedKeyUsage = serverAuth

[alt_names]
DNS.1 = localhost
DNS.2 = *.local
IP.1 = 127.0.0.1
IP.2 = 192.168.1.1
IP.3 = 10.0.0.1
IP.4 = 172.16.0.1
EOF

openssl x509 -req -in server.csr -CA ca.crt -CAkey ca.key -CAcreateserial \
    -out server.crt -days $DAYS_VALID -extfile server-ext.cnf

rm server.csr server-ext.cnf
echo "✅ Server certificate created: server.crt, server.key"
echo ""

# 3. Generate Client Template Certificate (optional - for testing)
echo "📜 Step 4/4: Generating client template certificate..."
openssl genrsa -out client-template.key 2048
openssl req -new -key client-template.key -out client-template.csr \
    -subj "/C=US/ST=Local/L=Local/O=Jarvis/CN=test-device"
openssl x509 -req -in client-template.csr -CA ca.crt -CAkey ca.key \
    -CAcreateserial -out client-template.crt -days $DAYS_VALID
rm client-template.csr
echo "✅ Client template created: client-template.crt, client-template.key"
echo ""

# 4. Extract and display server certificate fingerprint
echo "🔍 Extracting server certificate fingerprint..."
FINGERPRINT=$(openssl x509 -in server.crt -noout -fingerprint -sha256 | \
    sed 's/SHA256 Fingerprint=/sha256:/' | tr -d ' ')
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✨ Certificate Generation Complete!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "📋 Generated Files:"
echo "   CA:     ca.crt, ca.key"
echo "   Server: server.crt, server.key"
echo "   Client: client-template.crt, client-template.key"
echo ""
echo "🔑 SERVER CERTIFICATE FINGERPRINT (for Android pinning):"
echo ""
echo "   $FINGERPRINT"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "⚠️  IMPORTANT:"
echo "   1. Copy the fingerprint above to your Android app code"
echo "   2. Keep ca.key and server.key SECURE and PRIVATE"
echo "   3. Never commit keys to version control"
echo "   4. For production, generate certificates on each deployment"
echo ""
echo "📝 Next Steps:"
echo "   1. cd ../orchestrator-v2"
echo "   2. npm install"
echo "   3. npm start"
echo "   4. Generate pairing QR: curl -X POST https://localhost:8443/api/pairing/qr -k"
echo ""

# Save fingerprint to file for easy reference
echo "$FINGERPRINT" > server-fingerprint.txt
echo "💾 Fingerprint saved to: server-fingerprint.txt"
echo ""
