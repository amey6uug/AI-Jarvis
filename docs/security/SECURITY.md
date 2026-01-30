# Security Guide - Jarvis Next Gen AI

## 🔐 Security Overview

Jarvis is designed with security as a top priority. This guide covers essential security practices for safe operation.

## Threat Model

### What we protect against:
- ✅ Unauthorized device access
- ✅ Command injection attacks
- ✅ Token theft
- ✅ Malicious command execution
- ✅ Network eavesdropping (with TLS)
- ✅ Privilege escalation

### What we DON'T protect against:
- ❌ Physical access to the device
- ❌ Compromised operating system
- ❌ Root/admin level malware
- ❌ DDoS attacks (use rate limiting + firewall)

## Core Security Principles

### 1. Authentication & Authorization

**Device Tokens**
- Each device has a unique JWT token
- Tokens include device ID and capabilities
- Tokens expire after 7 days by default
- Rotate tokens regularly

**User Tokens**
- Separate tokens for API access
- Shorter expiry (1 hour default)
- Can be revoked immediately

**Generating Secure Tokens:**
```bash
# Generate a device token with limited capabilities
node scripts/generate-token.js my-laptop web_access,notifications

# Generate a user token
set MODE=user  # Windows
export MODE=user  # macOS/Linux
node scripts/generate-token.js admin-user
```

### 2. Capability-Based Permissions

Each device token includes capabilities that limit what it can do:

```yaml
capabilities:
  - web_access        # Low risk
  - notifications     # Low risk
  - system_info       # Low risk
  - file_read         # Low-medium risk
  - screen_capture    # Medium risk
  - app_launch        # Medium risk
  - keyboard_control  # High risk
  - file_write        # High risk (not implemented by default)
  - remote_shell      # Critical risk (disabled by default)
```

**Principle of Least Privilege:**
Only grant capabilities that are actually needed.

### 3. Command Confirmation

Sensitive commands require explicit confirmation:

```yaml
# In agent config.yaml
security:
  require_confirmation:
    - type_text
    - run_app
    - file_write
```

This prevents accidental or malicious execution.

### 4. Whitelisting

**Application Whitelist:**
```yaml
security:
  whitelist_apps:
    - notepad
    - notepad.exe
    - chrome
    - firefox
    - code
```

Only whitelisted apps can be launched via `run_app`.

**Path Blacklist:**
```yaml
security:
  blocked_paths:
    - "C:\\Windows\\System32"
    - "/etc"
    - "/usr/bin"
```

Critical system directories are protected.

### 5. Input Validation

All command arguments are validated:
- Type checking (string, integer, etc.)
- Pattern matching (URLs, file paths)
- Range validation (min/max values)
- Length limits (prevent buffer overflows)

Example from `command-schema.json`:
```json
{
  "url": {
    "type": "string",
    "required": true,
    "pattern": "^https?://",
    "description": "Must be HTTP/HTTPS URL"
  }
}
```

### 6. Audit Logging

Every command is logged with:
- User ID
- Device ID
- Command name and arguments
- Result (success/failure)
- Timestamp
- Original text (for intent-based commands)

**Audit Log Location:** `orchestrator/logs/audit.json`

**Review logs regularly:**
```bash
# View last 20 commands
cat orchestrator/logs/audit.json | tail -n 20

# Search for failed commands
grep -i "failure" orchestrator/logs/audit.json

# Find commands from specific user
grep "admin-user" orchestrator/logs/audit.json
```

## Network Security

### 1. Enable TLS (Production)

**Generate certificates:**
```bash
# Self-signed for testing
openssl req -x509 -newkey rsa:4096 -nodes \
  -keyout orchestrator/certs/server.key \
  -out orchestrator/certs/server.crt \
  -days 365 -subj "/CN=localhost"
```

**Update orchestrator config:**
```json
{
  "server": {
    "tls": {
      "enabled": true,
      "cert": "./certs/server.crt",
      "key": "./certs/server.key"
    }
  }
}
```

**Update agent config:**
```yaml
orchestrator:
  url: "wss://localhost:3000"  # Note: wss:// not ws://
  use_tls: true
```

### 2. Firewall Rules

**Block external access** (allow only local network):

**Windows:**
```powershell
New-NetFirewallRule -DisplayName "Jarvis Orchestrator" `
  -Direction Inbound -LocalPort 3000 -Protocol TCP `
  -Action Allow -RemoteAddress LocalSubnet
```

**Linux:**
```bash
# Allow only local network (192.168.1.0/24)
sudo ufw allow from 192.168.1.0/24 to any port 3000
```

### 3. Use VPN for Remote Access

**Never expose Jarvis directly to the internet.**

Instead:
1. Set up a VPN (WireGuard, OpenVPN, Tailscale)
2. Connect devices via VPN
3. Keep orchestrator on private network

## Configuration Security

### 1. Protect Secrets

**Never commit secrets to Git:**
```bash
# These files are in .gitignore
config/config.json
config.yaml
*.key
*.pem
tokens/
```

**Use environment variables:**
```bash
# Windows
set JWT_SECRET=your-super-secret-key-here
set OPENAI_API_KEY=sk-...

# Linux/macOS
export JWT_SECRET=your-super-secret-key-here
export OPENAI_API_KEY=sk-...
```

### 2. Strong JWT Secret

Generate a strong secret:
```bash
# Generate 256-bit secret
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Update in `config/config.json`:
```json
{
  "security": {
    "jwtSecret": "YOUR_GENERATED_SECRET_HERE"
  }
}
```

### 3. File Permissions

**Orchestrator:**
```bash
# Lock down config files
chmod 600 orchestrator/config/config.json
chmod 600 orchestrator/certs/*.key
```

**Agent:**
```bash
chmod 600 agent/config.yaml
```

## Runtime Security

### 1. Run with Limited Privileges

**Don't run as root/admin** unless absolutely necessary.

**Linux: Use systemd with limited user:**
```bash
sudo useradd -r -s /bin/false jarvis
sudo chown -R jarvis:jarvis /opt/jarvis
```

**Windows: Run as standard user**, not Administrator.

### 2. Resource Limits

Prevent resource exhaustion:

```yaml
# agent/config.yaml
performance:
  max_screenshot_size: 5242880  # 5MB max
  command_timeout: 30           # 30s timeout
  max_concurrent_commands: 3    # Limit parallel execution
```

```json
// orchestrator/config/config.json
{
  "devices": {
    "maxDevices": 10,
    "heartbeatTimeout": 90000
  },
  "rateLimit": {
    "windowMs": 60000,
    "maxRequests": 100
  }
}
```

### 3. Regular Updates

Keep dependencies updated:
```bash
# Orchestrator
cd orchestrator
npm audit
npm update

# Agent
cd agent
pip list --outdated
pip install --upgrade -r requirements.txt
```

## Incident Response

### If a Token is Compromised:

1. **Revoke immediately** (implement token blacklist)
2. **Generate new token**
3. **Update device config**
4. **Review audit logs** for suspicious activity
5. **Rotate JWT secret** if needed

### If Unauthorized Command Detected:

1. **Stop the agent** immediately
2. **Check audit logs**
3. **Review device token capabilities**
4. **Tighten whitelist/blacklist**
5. **Consider adding confirmation** for that command

### If System Compromised:

1. **Disconnect from network**
2. **Stop all Jarvis services**
3. **Scan for malware**
4. **Rebuild if necessary**
5. **Regenerate all tokens**

## Production Checklist

Before deploying to production:

- [ ] TLS enabled for all connections
- [ ] Strong JWT secret (32+ bytes)
- [ ] Firewall rules in place
- [ ] Tokens rotated and secured
- [ ] Application whitelist configured
- [ ] Path blacklist configured
- [ ] Confirmation enabled for sensitive commands
- [ ] Audit logging enabled
- [ ] Log rotation configured
- [ ] Resource limits set
- [ ] Running as non-privileged user
- [ ] Dependencies updated
- [ ] Regular backup of audit logs
- [ ] Incident response plan documented

## Security Best Practices Summary

1. **Always use TLS** in production
2. **Rotate tokens** every 30-90 days
3. **Review audit logs** weekly
4. **Keep dependencies updated** monthly
5. **Use VPN** for remote access, never expose directly
6. **Implement rate limiting** to prevent abuse
7. **Run with minimum privileges** needed
8. **Test security** regularly (penetration testing)
9. **Monitor resource usage** for anomalies
10. **Have an incident response plan**

## Reporting Security Issues

If you discover a security vulnerability:
- **Do not** open a public issue
- Email details to your security team
- Include steps to reproduce
- Allow time for patching before disclosure

---

**Remember: Security is a process, not a product. Stay vigilant!**
