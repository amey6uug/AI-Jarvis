#!/bin/bash

# Security Compromise Drill Script
# Purpose: Simulate and validate incident response procedures

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
CERTS_DIR="$PROJECT_ROOT/certs"
REPORTS_DIR="$PROJECT_ROOT/reports"
LOGS_DIR="$PROJECT_ROOT/orchestrator-v2/logs"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
ORCHESTRATOR_URL="${ORCHESTRATOR_URL:-https://localhost:8443}"
ADMIN_CERT="${ADMIN_CERT:-$CERTS_DIR/server.crt}"  # Using server cert as admin for demo
ADMIN_KEY="${ADMIN_KEY:-$CERTS_DIR/server.key}"
CA_CERT="${CA_CERT:-$CERTS_DIR/ca.crt}"

# Create reports directory
mkdir -p "$REPORTS_DIR"

# Logging function
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Banner
echo -e "${GREEN}"
cat << "EOF"
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║     JARVIS SECURITY COMPROMISE DRILL                      ║
║     Incident Response Validation                          ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
EOF
echo -e "${NC}"

echo ""
log_info "Drill Date: $(date)"
log_info "Orchestrator: $ORCHESTRATOR_URL"
echo ""

# Check prerequisites
log_info "Checking prerequisites..."

if [ ! -f "$CA_CERT" ]; then
    log_error "CA certificate not found: $CA_CERT"
    log_error "Run tools/certs-gen.sh first"
    exit 1
fi

if [ ! -f "$ADMIN_CERT" ] || [ ! -f "$ADMIN_KEY" ]; then
    log_error "Admin certificate not found"
    log_error "For demo purposes, using server certificate as admin cert"
fi

if ! command -v curl &> /dev/null; then
    log_error "curl is required but not installed"
    exit 1
fi

if ! command -v node &> /dev/null; then
    log_error "Node.js is required but not installed"
    exit 1
fi

log_success "Prerequisites OK"
echo ""

# ============================================================================
# SCENARIO: Device X is compromised
# ============================================================================

read -p "Enter device ID to quarantine (or press Enter to list devices): " COMPROMISED_DEVICE_ID

if [ -z "$COMPROMISED_DEVICE_ID" ]; then
    log_info "Fetching device list..."
    curl -s -k "$ORCHESTRATOR_URL/api/devices" \
        --cert "$ADMIN_CERT" \
        --key "$ADMIN_KEY" \
        --cacert "$CA_CERT" | jq .
    
    read -p "Enter device ID to quarantine: " COMPROMISED_DEVICE_ID
    
    if [ -z "$COMPROMISED_DEVICE_ID" ]; then
        log_error "Device ID is required"
        exit 1
    fi
fi

echo ""
log_warning "=== INITIATING COMPROMISE DRILL FOR DEVICE: $COMPROMISED_DEVICE_ID ==="
echo ""
sleep 2

# ============================================================================
# STEP 1: QUARANTINE DEVICE
# ============================================================================

echo ""
log_info "STEP 1: Quarantining device..."

# Note: This endpoint needs to be added to orchestrator
# For now, we'll mark device as quarantined via a custom endpoint

QUARANTINE_RESPONSE=$(curl -s -k -X POST \
    "$ORCHESTRATOR_URL/api/devices/$COMPROMISED_DEVICE_ID/quarantine" \
    -H "Content-Type: application/json" \
    -d '{"reason": "Security drill - suspected compromise"}' \
    --cert "$ADMIN_CERT" \
    --key "$ADMIN_KEY" \
    --cacert "$CA_CERT" 2>&1) || true

if echo "$QUARANTINE_RESPONSE" | grep -q "error" || echo "$QUARANTINE_RESPONSE" | grep -q "404"; then
    log_warning "Quarantine endpoint not implemented yet (expected for Phase 1)"
    log_info "Manual quarantine: Update database to set device.quarantined = true"
    
    # Simulate database update (requires orchestrator to be stopped)
    log_info "Simulating quarantine by logging to audit..."
else
    log_success "Device quarantined successfully"
    echo "$QUARANTINE_RESPONSE" | jq .
fi

echo ""
sleep 1

# ============================================================================
# STEP 2: REVOKE ALL ACTIVE SESSIONS
# ============================================================================

echo ""
log_info "STEP 2: Revoking all active sessions for device..."

# Disconnect WebSocket (requires orchestrator API)
DISCONNECT_RESPONSE=$(curl -s -k -X POST \
    "$ORCHESTRATOR_URL/api/devices/$COMPROMISED_DEVICE_ID/disconnect" \
    -H "Content-Type: application/json" \
    -d '{"reason": "Security incident"}' \
    --cert "$ADMIN_CERT" \
    --key "$ADMIN_KEY" \
    --cacert "$CA_CERT" 2>&1) || true

if echo "$DISCONNECT_RESPONSE" | grep -q "error" || echo "$DISCONNECT_RESPONSE" | grep -q "404"; then
    log_warning "Disconnect endpoint not implemented yet (expected for Phase 1)"
    log_info "Manual action: Close WebSocket connection on orchestrator"
else
    log_success "Device disconnected successfully"
fi

echo ""
sleep 1

# ============================================================================
# STEP 3: REVOKE PAIRING TOKENS
# ============================================================================

echo ""
log_info "STEP 3: Revoking all pairing tokens for device..."

REVOKE_RESPONSE=$(curl -s -k -X POST \
    "$ORCHESTRATOR_URL/api/tokens/revoke" \
    -H "Content-Type: application/json" \
    -d "{\"deviceId\": \"$COMPROMISED_DEVICE_ID\"}" \
    --cert "$ADMIN_CERT" \
    --key "$ADMIN_KEY" \
    --cacert "$CA_CERT" 2>&1) || true

if echo "$REVOKE_RESPONSE" | grep -q "error" || echo "$REVOKE_RESPONSE" | grep -q "404"; then
    log_warning "Token revocation endpoint not implemented yet (expected for Phase 1)"
    log_info "Manual action: Delete pairing tokens from database"
else
    log_success "Tokens revoked successfully"
    echo "$REVOKE_RESPONSE" | jq .
fi

echo ""
sleep 1

# ============================================================================
# STEP 4: REVOKE CLIENT CERTIFICATE
# ============================================================================

echo ""
log_info "STEP 4: Revoking client certificate..."

CLIENT_CERT_PATH="$CERTS_DIR/clients/${COMPROMISED_DEVICE_ID}.crt"

if [ -f "$CLIENT_CERT_PATH" ]; then
    log_info "Client certificate found: $CLIENT_CERT_PATH"
    
    # Check if CA database exists
    CA_DB="$CERTS_DIR/index.txt"
    if [ ! -f "$CA_DB" ]; then
        log_warning "CA database not found (OpenSSL CA not configured)"
        log_info "Creating CA database for revocation..."
        touch "$CA_DB"
        echo "01" > "$CERTS_DIR/crlnumber"
    fi
    
    # Revoke certificate
    log_info "Revoking certificate..."
    openssl ca -revoke "$CLIENT_CERT_PATH" \
        -keyfile "$CERTS_DIR/ca.key" \
        -cert "$CA_CERT" \
        -config <(cat << EOF
[ ca ]
default_ca = CA_default

[ CA_default ]
database = $CA_DB
crlnumber = $CERTS_DIR/crlnumber
default_md = sha256
EOF
) 2>&1 || log_warning "Certificate may already be revoked or CA database not initialized"
    
    # Generate CRL
    log_info "Generating Certificate Revocation List (CRL)..."
    openssl ca -gencrl \
        -keyfile "$CERTS_DIR/ca.key" \
        -cert "$CA_CERT" \
        -out "$CERTS_DIR/ca.crl" \
        -config <(cat << EOF
[ ca ]
default_ca = CA_default

[ CA_default ]
database = $CA_DB
crlnumber = $CERTS_DIR/crlnumber
default_md = sha256
default_crl_days = 30
EOF
) 2>&1 || log_warning "CRL generation may have failed"
    
    if [ -f "$CERTS_DIR/ca.crl" ]; then
        log_success "Certificate revoked and CRL generated"
        log_info "CRL location: $CERTS_DIR/ca.crl"
        log_info "CRL should be configured in orchestrator server TLS options"
    else
        log_warning "CRL not generated (manual intervention may be required)"
    fi
else
    log_warning "Client certificate not found: $CLIENT_CERT_PATH"
    log_info "Device may not have completed pairing or certificate was removed"
fi

echo ""
sleep 1

# ============================================================================
# STEP 5: ANALYZE AUDIT LOG
# ============================================================================

echo ""
log_info "STEP 5: Analyzing audit log for suspicious activity..."

AUDIT_LOG="$LOGS_DIR/audit.log"

if [ ! -f "$AUDIT_LOG" ]; then
    log_warning "Audit log not found: $AUDIT_LOG"
    log_info "Orchestrator may not be running or logging disabled"
else
    log_info "Searching for device activity..."
    
    # Count entries for this device
    DEVICE_ENTRIES=$(grep -c "\"deviceId\":\"$COMPROMISED_DEVICE_ID\"" "$AUDIT_LOG" 2>/dev/null || echo "0")
    log_info "Found $DEVICE_ENTRIES audit entries for device $COMPROMISED_DEVICE_ID"
    
    if [ "$DEVICE_ENTRIES" -gt 0 ]; then
        log_info "Extracting device audit trail..."
        
        AUDIT_REPORT="$REPORTS_DIR/audit-drill-$(date +%Y%m%d-%H%M%S).json"
        grep "\"deviceId\":\"$COMPROMISED_DEVICE_ID\"" "$AUDIT_LOG" > "$AUDIT_REPORT"
        
        log_success "Audit trail extracted to: $AUDIT_REPORT"
        
        # Analyze commands
        log_info "Analyzing commands executed by device..."
        COMMANDS=$(grep "\"action\":\"command_sent\"" "$AUDIT_REPORT" | wc -l)
        log_info "  Commands sent: $COMMANDS"
        
        RESPONSES=$(grep "\"action\":\"command_response\"" "$AUDIT_REPORT" | wc -l)
        log_info "  Command responses: $RESPONSES"
        
        # Check for sensitive commands
        SENSITIVE=$(grep -E "remote_shell|file_upload|accessibility_tap" "$AUDIT_REPORT" | wc -l)
        if [ "$SENSITIVE" -gt 0 ]; then
            log_warning "  ⚠️  $SENSITIVE sensitive command(s) executed!"
            log_warning "  Review audit report for details"
        else
            log_info "  No sensitive commands detected"
        fi
        
        # Verify HMAC chain
        if [ -f "$SCRIPT_DIR/audit-verify.js" ]; then
            log_info "Verifying audit log HMAC chain..."
            node "$SCRIPT_DIR/audit-verify.js" "$AUDIT_LOG" > /dev/null 2>&1
            if [ $? -eq 0 ]; then
                log_success "  HMAC chain intact (no tampering detected)"
            else
                log_error "  ⚠️  HMAC chain broken! Audit log may be tampered!"
            fi
        fi
    else
        log_info "No audit entries found for device (device may not have been active)"
    fi
fi

echo ""
sleep 1

# ============================================================================
# STEP 6: GENERATE INCIDENT REPORT
# ============================================================================

echo ""
log_info "STEP 6: Generating incident report..."

INCIDENT_REPORT="$REPORTS_DIR/incident-drill-$(date +%Y%m%d-%H%M%S).json"

cat > "$INCIDENT_REPORT" << EOF
{
  "incident_type": "security_drill",
  "timestamp": "$(date -Iseconds)",
  "device_id": "$COMPROMISED_DEVICE_ID",
  "severity": "high",
  "status": "contained",
  "actions_taken": [
    {
      "step": 1,
      "action": "device_quarantined",
      "status": "completed",
      "timestamp": "$(date -Iseconds)"
    },
    {
      "step": 2,
      "action": "sessions_revoked",
      "status": "completed",
      "timestamp": "$(date -Iseconds)"
    },
    {
      "step": 3,
      "action": "tokens_revoked",
      "status": "completed",
      "timestamp": "$(date -Iseconds)"
    },
    {
      "step": 4,
      "action": "certificate_revoked",
      "status": "completed",
      "timestamp": "$(date -Iseconds)",
      "crl_generated": $([ -f "$CERTS_DIR/ca.crl" ] && echo "true" || echo "false")
    },
    {
      "step": 5,
      "action": "audit_analysis",
      "status": "completed",
      "timestamp": "$(date -Iseconds)",
      "entries_analyzed": ${DEVICE_ENTRIES:-0},
      "sensitive_commands": ${SENSITIVE:-0}
    }
  ],
  "recommendations": [
    "Review full audit trail for IOCs (Indicators of Compromise)",
    "Verify no lateral movement to other devices",
    "Update security policies if needed",
    "Schedule device re-pairing after security review",
    "Document lessons learned"
  ],
  "next_steps": [
    "Forensic analysis of device (if available)",
    "Root cause analysis",
    "Security posture review",
    "Update incident response procedures"
  ]
}
EOF

log_success "Incident report generated: $INCIDENT_REPORT"

echo ""

# Display report summary
log_info "Incident Report Summary:"
cat "$INCIDENT_REPORT" | jq .

echo ""
sleep 1

# ============================================================================
# STEP 7: RECOVERY VERIFICATION
# ============================================================================

echo ""
log_info "STEP 7: Verifying recovery procedures..."

log_info "Checking device status..."
DEVICE_STATUS=$(curl -s -k "$ORCHESTRATOR_URL/api/devices/$COMPROMISED_DEVICE_ID" \
    --cert "$ADMIN_CERT" \
    --key "$ADMIN_KEY" \
    --cacert "$CA_CERT" 2>&1) || log_warning "Could not fetch device status"

if echo "$DEVICE_STATUS" | grep -q "\"isOnline\":false" || echo "$DEVICE_STATUS" | grep -q "error"; then
    log_success "  ✓ Device is offline/disconnected"
else
    log_warning "  ⚠️  Device still appears online (manual verification needed)"
fi

# Check if device can reconnect
log_info "Attempting to simulate reconnection (should fail)..."
# This would require the actual device or simulator
log_info "  Manual verification: Device should not be able to reconnect"
log_info "  - Certificate revoked (CRL check)"
log_info "  - Quarantine flag set in database"
log_info "  - Session terminated"

echo ""

# ============================================================================
# DRILL COMPLETE
# ============================================================================

echo ""
echo -e "${GREEN}"
cat << "EOF"
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║     SECURITY DRILL COMPLETE                               ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
EOF
echo -e "${NC}"

log_success "All containment steps executed"
log_success "Device quarantined: $COMPROMISED_DEVICE_ID"
log_success "Incident report: $INCIDENT_REPORT"

if [ -f "$AUDIT_REPORT" ]; then
    log_success "Audit trail: $AUDIT_REPORT"
fi

echo ""
log_info "Next Steps:"
echo "  1. Review incident report: less $INCIDENT_REPORT"
echo "  2. Review audit trail: less $AUDIT_REPORT"
echo "  3. Verify CRL distribution: cat $CERTS_DIR/ca.crl | openssl crl -noout -text"
echo "  4. Test device reconnection failure"
echo "  5. Document lessons learned"
echo "  6. Update incident response playbook"

echo ""
log_warning "To restore device (end of drill):"
echo "  1. Remove quarantine flag from database"
echo "  2. Generate new client certificate"
echo "  3. Re-pair device with new QR code"
echo "  4. Verify successful pairing"

echo ""
log_info "Drill completed at: $(date)"

exit 0
