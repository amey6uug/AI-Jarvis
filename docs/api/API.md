# API Documentation - Jarvis Next Gen AI

Complete REST API reference for the Jarvis orchestrator.

## Base URL

```
http://localhost:3000
```

## Authentication

All API endpoints (except `/health`) require authentication via JWT token in the Authorization header:

```
Authorization: Bearer YOUR_USER_TOKEN_HERE
```

### Generating Tokens

**User Token:**
```bash
cd orchestrator
set MODE=user  # Windows
export MODE=user  # macOS/Linux
node scripts/generate-token.js user-id
```

**Device Token:**
```bash
node scripts/generate-token.js device-id capability1,capability2
```

## Endpoints

### Health Check

```http
GET /health
```

Check if the orchestrator is running.

**Authentication:** Not required

**Response:**
```json
{
  "status": "healthy",
  "timestamp": 1699160000000
}
```

---

### Execute Command

```http
POST /api/command
```

Execute a structured command on a device.

**Authentication:** Required (User token)

**Request Body:**
```json
{
  "deviceId": "my-laptop",
  "command": "open_url",
  "args": {
    "url": "https://example.com"
  }
}
```

**Response (Success):**
```json
{
  "success": true,
  "result": {
    "success": true,
    "url": "https://example.com"
  }
}
```

**Response (Needs Confirmation):**
```json
{
  "success": false,
  "requiresConfirmation": true,
  "confirmationId": "confirm-1699160000-abc123",
  "message": "Command 'run_app' requires confirmation..."
}
```

**Response (Error):**
```json
{
  "success": false,
  "error": "Device my-laptop is not connected"
}
```

**Status Codes:**
- `200` - Success
- `400` - Bad request (missing parameters)
- `401` - Unauthorized (invalid token)
- `404` - Device not found
- `500` - Server error

---

### Natural Language Command

```http
POST /api/intent
```

Execute a command using natural language.

**Authentication:** Required (User token)

**Request Body:**
```json
{
  "text": "open google.com",
  "deviceId": "my-laptop"  // Optional, can be inferred from text
}
```

**Response (Success):**
```json
{
  "success": true,
  "result": {
    "success": true,
    "url": "https://google.com"
  },
  "intent": {
    "command": "open_url",
    "args": {
      "url": "https://google.com"
    },
    "confidence": 0.9
  }
}
```

**Response (Cannot Parse):**
```json
{
  "success": false,
  "message": "Could not understand the command",
  "suggestions": [
    "Try: 'open https://example.com'",
    "Try: 'take a screenshot'"
  ]
}
```

**Features:**
- Uses OpenAI GPT-4 if API key configured
- Falls back to rule-based parsing if no LLM
- Returns parsed intent for debugging

---

### Confirm Command

```http
POST /api/confirm/:confirmationId
```

Confirm execution of a command that requires confirmation.

**Authentication:** Required (User token)

**Example:**
```http
POST /api/confirm/confirm-1699160000-abc123
```

**Response:**
Same as `/api/command` - executes the pending command

**Note:** Confirmations expire after 5 minutes

---

### List Devices

```http
GET /api/devices
```

Get list of all connected devices.

**Authentication:** Required (User token)

**Response:**
```json
{
  "devices": [
    {
      "id": "my-laptop",
      "capabilities": [
        "web_access",
        "app_launch",
        "screen_capture"
      ],
      "status": "online",
      "connectedAt": 1699160000000,
      "lastHeartbeat": 1699160030000
    },
    {
      "id": "my-phone",
      "capabilities": [
        "app_launch",
        "system_info"
      ],
      "status": "online",
      "connectedAt": 1699160000000,
      "lastHeartbeat": 1699160035000
    }
  ]
}
```

---

### Get Device Capabilities

```http
GET /api/devices/:deviceId/capabilities
```

Get capabilities for a specific device.

**Authentication:** Required (User token)

**Example:**
```http
GET /api/devices/my-laptop/capabilities
```

**Response:**
```json
{
  "capabilities": [
    "web_access",
    "app_launch",
    "screen_capture",
    "notifications",
    "system_info"
  ]
}
```

**Status Codes:**
- `200` - Success
- `404` - Device not found

---

### Get Audit Logs

```http
GET /api/audit
```

Retrieve audit logs with optional filtering.

**Authentication:** Required (User token)

**Query Parameters:**
- `userId` (optional) - Filter by user ID
- `deviceId` (optional) - Filter by device ID
- `command` (optional) - Filter by command name
- `startDate` (optional) - ISO date string
- `endDate` (optional) - ISO date string
- `limit` (optional) - Max results (default: 100)

**Example:**
```http
GET /api/audit?deviceId=my-laptop&limit=20
```

**Response:**
```json
{
  "logs": [
    {
      "user": "admin-user",
      "deviceId": "my-laptop",
      "command": "open_url",
      "args": {
        "url": "https://example.com"
      },
      "result": "success",
      "timestamp": 1699160000000,
      "date": "2023-11-05T12:00:00.000Z"
    },
    {
      "user": "admin-user",
      "deviceId": "my-laptop",
      "originalText": "take a screenshot",
      "parsedCommand": "screenshot",
      "args": {
        "region": "full"
      },
      "result": "success",
      "timestamp": 1699160030000,
      "date": "2023-11-05T12:00:30.000Z"
    }
  ]
}
```

---

## Error Responses

All endpoints return consistent error format:

```json
{
  "error": "Error message here"
}
```

### Common Error Messages

**Authentication Errors:**
- `"No token provided"` - Missing Authorization header
- `"Invalid token"` - Token signature invalid
- `"Token expired"` - Token past expiration
- `"Token revoked or invalid"` - Token has been revoked

**Validation Errors:**
- `"deviceId and command required"` - Missing required parameters
- `"text required"` - Missing text for intent parsing
- `"Unknown command: xyz"` - Command doesn't exist
- `"Invalid arguments: ..."` - Argument validation failed

**Authorization Errors:**
- `"Device xyz is not connected"` - Device offline
- `"Device lacks required capability: ..."` - Capability missing
- `"App 'xyz' is not in whitelist"` - App not allowed

**Execution Errors:**
- `"Command timeout"` - Device didn't respond in time
- `"Failed to launch app: ..."` - Execution failed
- `"Screenshot too large: ..."` - Result exceeds size limit

---

## Rate Limiting

**Default Limits:**
- 100 requests per minute per IP
- Configurable in `config/config.json`

**Rate Limit Headers:**
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1699160060
```

**Rate Limit Exceeded:**
```json
{
  "error": "Too many requests from this IP"
}
```
Status: `429 Too Many Requests`

---

## WebSocket API

For direct device communication (used by agents).

### Connection

```javascript
const ws = new WebSocket('ws://localhost:3000');
```

### Authentication

After connection, send:
```json
{
  "type": "auth",
  "token": "DEVICE_TOKEN_HERE"
}
```

**Success Response:**
```json
{
  "type": "auth_success",
  "deviceId": "my-laptop",
  "capabilities": ["web_access", "app_launch"]
}
```

**Failure Response:**
```json
{
  "type": "auth_failed",
  "reason": "Invalid token"
}
```

### Heartbeat

Send every 30 seconds:
```json
{
  "type": "heartbeat",
  "deviceId": "my-laptop",
  "ts": 1699160000,
  "capabilities": ["web_access", "app_launch"]
}
```

**Acknowledgment:**
```json
{
  "type": "heartbeat_ack",
  "timestamp": 1699160000000
}
```

### Command Execution

**Receive Command:**
```json
{
  "type": "command",
  "id": "cmd-1699160000-abc123",
  "command": "open_url",
  "args": {
    "url": "https://example.com"
  },
  "timestamp": 1699160000000
}
```

**Send Response:**
```json
{
  "type": "command_response",
  "id": "cmd-1699160000-abc123",
  "deviceId": "my-laptop",
  "result": {
    "success": true,
    "url": "https://example.com"
  },
  "timestamp": 1699160001000
}
```

**Send Error:**
```json
{
  "type": "command_response",
  "id": "cmd-1699160000-abc123",
  "deviceId": "my-laptop",
  "error": "Failed to open URL",
  "timestamp": 1699160001000
}
```

### Status Update

Send status changes:
```json
{
  "type": "status",
  "status": "busy"  // or "idle", "error"
}
```

---

## Client Libraries

### JavaScript/Node.js

```javascript
const axios = require('axios');

class JarvisClient {
  constructor(baseUrl, token) {
    this.baseUrl = baseUrl;
    this.token = token;
  }

  async executeCommand(deviceId, command, args) {
    const response = await axios.post(
      `${this.baseUrl}/api/command`,
      { deviceId, command, args },
      {
        headers: {
          'Authorization': `Bearer ${this.token}`,
          'Content-Type': 'application/json'
        }
      }
    );
    return response.data;
  }

  async naturalLanguage(text, deviceId) {
    const response = await axios.post(
      `${this.baseUrl}/api/intent`,
      { text, deviceId },
      {
        headers: {
          'Authorization': `Bearer ${this.token}`,
          'Content-Type': 'application/json'
        }
      }
    );
    return response.data;
  }

  async getDevices() {
    const response = await axios.get(
      `${this.baseUrl}/api/devices`,
      {
        headers: {
          'Authorization': `Bearer ${this.token}`
        }
      }
    );
    return response.data.devices;
  }
}

// Usage
const client = new JarvisClient('http://localhost:3000', 'YOUR_TOKEN');
await client.executeCommand('my-laptop', 'screenshot', { region: 'full' });
```

### Python

```python
import requests

class JarvisClient:
    def __init__(self, base_url, token):
        self.base_url = base_url
        self.token = token
        self.headers = {
            'Authorization': f'Bearer {token}',
            'Content-Type': 'application/json'
        }
    
    def execute_command(self, device_id, command, args):
        response = requests.post(
            f'{self.base_url}/api/command',
            json={
                'deviceId': device_id,
                'command': command,
                'args': args
            },
            headers=self.headers
        )
        return response.json()
    
    def natural_language(self, text, device_id=None):
        response = requests.post(
            f'{self.base_url}/api/intent',
            json={'text': text, 'deviceId': device_id},
            headers=self.headers
        )
        return response.json()
    
    def get_devices(self):
        response = requests.get(
            f'{self.base_url}/api/devices',
            headers=self.headers
        )
        return response.json()['devices']

# Usage
client = JarvisClient('http://localhost:3000', 'YOUR_TOKEN')
result = client.execute_command('my-laptop', 'screenshot', {'region': 'full'})
```

### cURL Examples

**Execute Command:**
```bash
curl -X POST http://localhost:3000/api/command \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "deviceId": "my-laptop",
    "command": "open_url",
    "args": {"url": "https://example.com"}
  }'
```

**Natural Language:**
```bash
curl -X POST http://localhost:3000/api/intent \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "text": "take a screenshot",
    "deviceId": "my-laptop"
  }'
```

**Get Devices:**
```bash
curl http://localhost:3000/api/devices \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## Best Practices

1. **Always validate responses:**
   ```javascript
   if (response.success) {
     // Handle success
   } else if (response.requiresConfirmation) {
     // Handle confirmation flow
   } else {
     // Handle error
   }
   ```

2. **Implement retry logic:**
   ```javascript
   async function executeWithRetry(command, maxRetries = 3) {
     for (let i = 0; i < maxRetries; i++) {
       try {
         return await client.executeCommand(command);
       } catch (error) {
         if (i === maxRetries - 1) throw error;
         await sleep(1000 * (i + 1));
       }
     }
   }
   ```

3. **Handle timeouts:**
   ```javascript
   const response = await axios.post(url, data, {
     timeout: 30000  // 30 seconds
   });
   ```

4. **Store tokens securely:**
   - Never hardcode tokens in source code
   - Use environment variables
   - Store in secure configuration

5. **Monitor audit logs:**
   - Regularly check for suspicious activity
   - Set up alerts for critical commands

---

## Security Considerations

1. **Always use HTTPS in production**
2. **Rotate tokens regularly** (every 30-90 days)
3. **Use short token expiry** for user tokens
4. **Implement rate limiting** on client side too
5. **Validate all input** before sending
6. **Never log tokens** in application logs
7. **Handle token expiry** gracefully with refresh

---

For more information, see:
- [Command Reference](COMMANDS.md)
- [Security Guide](SECURITY.md)
- [Architecture Overview](ARCHITECTURE.md)
