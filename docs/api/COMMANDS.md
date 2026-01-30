# Command Reference - Jarvis Next Gen AI

Complete reference for all available commands.

## Command Format

### Natural Language (Intent API)
```
POST /api/intent
{
  "text": "open google.com",
  "deviceId": "my-laptop"  // optional
}
```

### Structured (Command API)
```
POST /api/command
{
  "deviceId": "my-laptop",
  "command": "open_url",
  "args": {
    "url": "https://google.com"
  }
}
```

---

## Web Commands

### open_url

Open a URL in the default browser.

**Capabilities Required:** `web_access`  
**Confirmation:** No  
**Risk Level:** Low

**Arguments:**
- `url` (string, required): HTTP or HTTPS URL

**Example:**
```json
{
  "command": "open_url",
  "args": {
    "url": "https://github.com"
  }
}
```

**Natural Language:**
- "Open github.com"
- "Go to https://stackoverflow.com"
- "Browse to example.com"

---

## Application Commands

### run_app

Launch an application on the device.

**Capabilities Required:** `app_launch`  
**Confirmation:** Yes  
**Risk Level:** Medium

**Arguments:**
- `app_name` (string, required): Application name or path (must be whitelisted)

**Example:**
```json
{
  "command": "run_app",
  "args": {
    "app_name": "notepad"
  }
}
```

**Natural Language:**
- "Launch notepad"
- "Open Chrome"
- "Start Visual Studio Code"

**Security:**
- Only whitelisted applications can be launched
- Configure whitelist in `agent/config.yaml`:
```yaml
security:
  whitelist_apps:
    - notepad
    - chrome
    - code
```

---

## Screen Commands

### screenshot

Capture the screen and return as base64-encoded image.

**Capabilities Required:** `screen_capture`  
**Confirmation:** No  
**Risk Level:** Medium

**Arguments:**
- `region` (string, optional): "full", "window", or "selection" (default: "full")

**Example:**
```json
{
  "command": "screenshot",
  "args": {
    "region": "full"
  }
}
```

**Natural Language:**
- "Take a screenshot"
- "Capture the screen"
- "Get a screenshot"

**Result:**
```json
{
  "success": true,
  "image": "base64_encoded_jpeg...",
  "format": "jpeg",
  "size": 125684
}
```

**Limits:**
- Max size: 5 MB (configurable)
- Format: JPEG
- Quality: 85% (configurable)

---

## Input Commands

### type_text

Simulate keyboard input to type text.

**Capabilities Required:** `keyboard_control`  
**Confirmation:** Yes  
**Risk Level:** High

**Arguments:**
- `text` (string, required): Text to type (max 1000 chars)
- `delay_ms` (integer, optional): Delay between keystrokes in ms (default: 50, range: 0-1000)

**Example:**
```json
{
  "command": "type_text",
  "args": {
    "text": "Hello, World!",
    "delay_ms": 100
  }
}
```

**Natural Language:**
- "Type 'Hello World'"
- "Enter text: my password is secret"

**Security Warning:**
- ⚠️ Extremely dangerous if misused
- ⚠️ Can type into any active window
- ⚠️ Requires confirmation by default
- ⚠️ Be careful with sensitive data

---

## Notification Commands

### system_notification

Show a system notification.

**Capabilities Required:** `notifications`  
**Confirmation:** No  
**Risk Level:** Low

**Arguments:**
- `title` (string, required): Notification title (max 100 chars)
- `message` (string, required): Notification message (max 500 chars)
- `urgency` (string, optional): "low", "normal", or "critical" (default: "normal")

**Example:**
```json
{
  "command": "system_notification",
  "args": {
    "title": "Reminder",
    "message": "Meeting in 10 minutes",
    "urgency": "normal"
  }
}
```

**Natural Language:**
- "Show notification: Meeting soon"
- "Notify me: Take a break"
- "Display message: Task complete"

---

## File Commands

### file_info

Get information about a file or directory.

**Capabilities Required:** `file_read`  
**Confirmation:** No  
**Risk Level:** Low

**Arguments:**
- `path` (string, required): File or directory path

**Example:**
```json
{
  "command": "file_info",
  "args": {
    "path": "C:\\Users\\me\\document.txt"
  }
}
```

**Result:**
```json
{
  "success": true,
  "path": "C:\\Users\\me\\document.txt",
  "exists": true,
  "is_file": true,
  "is_dir": false,
  "size": 1024,
  "modified": 1699160000,
  "created": 1699150000
}
```

**Natural Language:**
- "Check file C:\\Users\\me\\doc.txt"
- "Get info about /home/user/file.txt"

**Security:**
- Blocked paths are protected (configured in `config.yaml`)
- Only reads metadata, not content

---

## System Commands

### get_system_info

Get system information (CPU, RAM, disk usage).

**Capabilities Required:** `system_info`  
**Confirmation:** No  
**Risk Level:** Low

**Arguments:** None

**Example:**
```json
{
  "command": "get_system_info",
  "args": {}
}
```

**Result:**
```json
{
  "success": true,
  "platform": "Windows",
  "cpu": {
    "percent": 25.4,
    "count": 8
  },
  "memory": {
    "total": 17179869184,
    "available": 8589934592,
    "percent": 50.0
  },
  "disk": {
    "total": 512110190592,
    "used": 256055095296,
    "free": 256055095296,
    "percent": 50.0
  }
}
```

**Natural Language:**
- "Get system info"
- "Show CPU and RAM"
- "Check disk space"

---

## Mobile Commands

### open_app (Android)

Open a mobile app by package name.

**Capabilities Required:** `app_launch`  
**Confirmation:** No  
**Risk Level:** Low  
**Platform:** Android only

**Arguments:**
- `package` (string, required): App package name (e.g., "com.android.chrome")

**Example:**
```json
{
  "command": "open_app",
  "args": {
    "package": "com.spotify.music"
  }
}
```

**Natural Language:**
- "Open Spotify"
- "Launch Chrome on my phone"

---

### get_battery (Mobile)

Get battery status.

**Capabilities Required:** `system_info`  
**Confirmation:** No  
**Risk Level:** Low  
**Platform:** Android, iOS

**Arguments:** None

**Example:**
```json
{
  "command": "get_battery",
  "args": {}
}
```

**Result:**
```json
{
  "success": true,
  "level": 85,
  "charging": false,
  "plugged": "usb"
}
```

**Natural Language:**
- "Check battery"
- "What's my phone's battery level?"

---

### set_volume (Android)

Set device volume level.

**Capabilities Required:** `audio_control`  
**Confirmation:** No  
**Risk Level:** Low  
**Platform:** Android only

**Arguments:**
- `level` (integer, required): Volume 0-100
- `stream` (string, optional): "media", "ring", or "alarm" (default: "media")

**Example:**
```json
{
  "command": "set_volume",
  "args": {
    "level": 50,
    "stream": "media"
  }
}
```

**Natural Language:**
- "Set volume to 50"
- "Turn volume down to 20"
- "Set ringer volume to maximum"

---

## Command Patterns

### Confirmation Flow

For commands requiring confirmation:

1. **Initial Request:**
```json
POST /api/command
{
  "deviceId": "my-laptop",
  "command": "run_app",
  "args": { "app_name": "notepad" }
}
```

2. **Response with Confirmation:**
```json
{
  "success": false,
  "requiresConfirmation": true,
  "confirmationId": "confirm-1699160000-abc123",
  "message": "Command 'run_app' requires confirmation..."
}
```

3. **Confirm:**
```json
POST /api/confirm/confirm-1699160000-abc123
```

4. **Execution:**
```json
{
  "success": true,
  "result": { ... }
}
```

---

## Error Handling

### Common Errors

**Device Not Found:**
```json
{
  "success": false,
  "error": "Device my-laptop is not connected"
}
```

**Missing Capability:**
```json
{
  "success": false,
  "error": "Device lacks required capability: keyboard_control"
}
```

**Invalid Arguments:**
```json
{
  "success": false,
  "error": "Invalid arguments: url must be a string"
}
```

**Permission Denied:**
```json
{
  "success": false,
  "error": "App 'cmd.exe' is not in whitelist"
}
```

**Timeout:**
```json
{
  "success": false,
  "error": "Command timeout"
}
```

---

## Adding Custom Commands

To add a new command:

1. **Update schema** (`shared/command-schema.json`):
```json
"my_command": {
  "description": "Does something cool",
  "category": "custom",
  "requiresConfirmation": false,
  "capabilities": ["my_capability"],
  "args": {
    "param1": {
      "type": "string",
      "required": true
    }
  }
}
```

2. **Implement handler** (`agent/src/services/command_executor.py`):
```python
def _my_command(self, args):
    param1 = args.get('param1')
    # Do something
    return {'success': True, 'result': 'Done'}
```

3. **Register handler:**
```python
handlers = {
    # ...
    'my_command': self._my_command,
}
```

4. **Update UI** (optional) to add to command dropdown

---

## Best Practices

1. **Always validate input** before sending commands
2. **Use confirmation** for destructive operations
3. **Check capabilities** before sending commands
4. **Handle errors gracefully**
5. **Log important operations**
6. **Test with safe parameters first**
7. **Use whitelists** for sensitive commands
8. **Monitor audit logs** regularly

---

## Quick Reference Table

| Command | Risk | Confirmation | Capabilities |
|---------|------|--------------|--------------|
| `open_url` | Low | No | web_access |
| `run_app` | Medium | Yes | app_launch |
| `screenshot` | Medium | No | screen_capture |
| `type_text` | High | Yes | keyboard_control |
| `system_notification` | Low | No | notifications |
| `file_info` | Low | No | file_read |
| `get_system_info` | Low | No | system_info |
| `open_app` | Low | No | app_launch |
| `get_battery` | Low | No | system_info |
| `set_volume` | Low | No | audio_control |

---

For security considerations, see [SECURITY.md](SECURITY.md).
