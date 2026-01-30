# Visual Guide - Jarvis Next Gen AI

## System Overview

```
┌──────────────────────────────────────────────────────────────────┐
│                          USER LAYER                               │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐  │
│  │  Voice   │    │   Text   │    │   Web    │    │  Mobile  │  │
│  │  Input   │    │  Input   │    │    UI    │    │   App    │  │
│  │   🎤     │    │   ⌨️     │    │   💻     │    │   📱     │  │
│  └────┬─────┘    └────┬─────┘    └────┬─────┘    └────┬─────┘  │
└───────┼──────────────┼──────────────┼──────────────┼────────────┘
        │              │              │              │
        └──────────────┴──────────────┴──────────────┘
                       │
        ┌──────────────▼──────────────┐
        │   ORCHESTRATOR (Node.js)     │
        │   🧠 Brain of the System     │
        │                              │
        │  ┌────────────────────────┐ │
        │  │  HTTP/WebSocket Server │ │
        │  │   Port: 3000           │ │
        │  └──────────┬─────────────┘ │
        │             │                │
        │  ┌──────────▼─────────────┐ │
        │  │  Authentication        │ │
        │  │  • JWT Verification    │ │
        │  │  • Token Management    │ │
        │  └──────────┬─────────────┘ │
        │             │                │
        │  ┌──────────▼─────────────┐ │
        │  │  Intent Parser         │ │
        │  │  • NLP (OpenAI GPT-4)  │ │
        │  │  • Rule-based fallback │ │
        │  └──────────┬─────────────┘ │
        │             │                │
        │  ┌──────────▼─────────────┐ │
        │  │  Command Router        │ │
        │  │  • Validation          │ │
        │  │  • Authorization       │ │
        │  │  • Confirmation        │ │
        │  └──────────┬─────────────┘ │
        │             │                │
        │  ┌──────────▼─────────────┐ │
        │  │  Device Manager        │ │
        │  │  • WebSocket Conns     │ │
        │  │  • Heartbeat Monitor   │ │
        │  │  • Device Registry     │ │
        │  └──────────┬─────────────┘ │
        │             │                │
        │  ┌──────────▼─────────────┐ │
        │  │  Audit Logger          │ │
        │  │  • Immutable Logs      │ │
        │  │  • JSON Format         │ │
        │  └────────────────────────┘ │
        └──────────────┬───────────────┘
                       │ WebSocket (TLS)
        ┌──────────────┴───────────────┐
        │                              │
   ┌────▼────┐                    ┌────▼────┐
   │ AGENT 1 │                    │ AGENT 2 │
   │ 💻 Laptop│                   │ 📱 Phone│
   │         │                    │         │
   │ Python  │                    │ Kotlin  │
   │         │                    │         │
   │ ┌─────┐ │                    │ ┌─────┐ │
   │ │  WS │ │                    │ │  WS │ │
   │ │Client│◄────Heartbeat───────┤ │Client│ │
   │ └──┬──┘ │   Every 30s        │ └──┬──┘ │
   │    │    │                    │    │    │
   │ ┌──▼──┐ │                    │ ┌──▼──┐ │
   │ │Auth │ │                    │ │Auth │ │
   │ │Token│ │                    │ │Token│ │
   │ └──┬──┘ │                    │ └──┬──┘ │
   │    │    │                    │    │    │
   │ ┌──▼──┐ │                    │ ┌──▼──┐ │
   │ │Cmd  │ │                    │ │Cmd  │ │
   │ │Exec │ │                    │ │Exec │ │
   │ └──┬──┘ │                    │ └──┬──┘ │
   │    │    │                    │    │    │
   │    ▼    │                    │    ▼    │
   │ ┌─────┐ │                    │ ┌─────┐ │
   │ │OS   │ │                    │ │OS   │ │
   │ │APIs │ │                    │ │APIs │ │
   │ └─────┘ │                    │ └─────┘ │
   └─────────┘                    └─────────┘
```

## Command Flow Diagram

```
USER: "Open google.com"
  │
  ▼
┌─────────────────────────────────────┐
│ 1. Voice/Text Input                 │
│    • Web Speech API captures voice  │
│    • Converts to text               │
└─────────────┬───────────────────────┘
              │
              ▼
┌─────────────────────────────────────┐
│ 2. Send to Orchestrator             │
│    POST /api/intent                 │
│    {                                │
│      "text": "open google.com",     │
│      "deviceId": "my-laptop"        │
│    }                                │
└─────────────┬───────────────────────┘
              │
              ▼
┌─────────────────────────────────────┐
│ 3. Authentication                   │
│    • Verify Bearer token            │
│    • Extract user ID                │
│    • Check permissions              │
└─────────────┬───────────────────────┘
              │
              ▼
┌─────────────────────────────────────┐
│ 4. Intent Parsing                   │
│    • Send to OpenAI GPT-4           │
│    • OR use rule-based parser       │
│    • Extract command + arguments    │
│    Result: {                        │
│      "command": "open_url",         │
│      "args": {                      │
│        "url": "https://google.com"  │
│      }                              │
│    }                                │
└─────────────┬───────────────────────┘
              │
              ▼
┌─────────────────────────────────────┐
│ 5. Validation                       │
│    • Command exists?                │
│    • Arguments valid?               │
│    • Device online?                 │
│    • Has capabilities?              │
└─────────────┬───────────────────────┘
              │
              ▼
┌─────────────────────────────────────┐
│ 6. Authorization                    │
│    • Check device capabilities      │
│    • Check whitelist (if app)       │
│    • Check confirmation (if needed) │
└─────────────┬───────────────────────┘
              │
              ▼
┌─────────────────────────────────────┐
│ 7. Route to Device                  │
│    • Find device WebSocket          │
│    • Generate command ID            │
│    • Send command packet            │
│    {                                │
│      "type": "command",             │
│      "id": "cmd-123",               │
│      "command": "open_url",         │
│      "args": {...}                  │
│    }                                │
└─────────────┬───────────────────────┘
              │ WebSocket
              ▼
┌─────────────────────────────────────┐
│ 8. Agent Receives Command           │
│    • Parse command packet           │
│    • Validate security              │
│    • Check whitelist/blacklist      │
└─────────────┬───────────────────────┘
              │
              ▼
┌─────────────────────────────────────┐
│ 9. Execute on Device                │
│    • Call command handler           │
│    • webbrowser.open(url)           │
│    • Capture result                 │
└─────────────┬───────────────────────┘
              │
              ▼
┌─────────────────────────────────────┐
│ 10. Send Response                   │
│    {                                │
│      "type": "command_response",    │
│      "id": "cmd-123",               │
│      "result": {                    │
│        "success": true,             │
│        "url": "https://google.com"  │
│      }                              │
│    }                                │
└─────────────┬───────────────────────┘
              │ WebSocket
              ▼
┌─────────────────────────────────────┐
│ 11. Orchestrator Receives Response  │
│    • Match command ID               │
│    • Resolve promise                │
│    • Return to user                 │
└─────────────┬───────────────────────┘
              │
              ▼
┌─────────────────────────────────────┐
│ 12. Audit Log                       │
│    • Record command                 │
│    • User, device, timestamp        │
│    • Result (success/failure)       │
│    • Append to audit.json           │
└─────────────┬───────────────────────┘
              │
              ▼
┌─────────────────────────────────────┐
│ 13. Return to User                  │
│    {                                │
│      "success": true,               │
│      "result": {...},               │
│      "intent": {...}                │
│    }                                │
│    • Display in UI                  │
│    • Show success message           │
└─────────────────────────────────────┘
```

## Authentication Flow

```
┌──────────────────────────────────────────┐
│  Device Startup                          │
└────────────┬─────────────────────────────┘
             │
             ▼
┌──────────────────────────────────────────┐
│ 1. Load config.yaml                      │
│    • Read device token                   │
│    • Read device ID                      │
│    • Read capabilities                   │
└────────────┬─────────────────────────────┘
             │
             ▼
┌──────────────────────────────────────────┐
│ 2. Connect WebSocket                     │
│    ws://localhost:3000                   │
└────────────┬─────────────────────────────┘
             │
             ▼
┌──────────────────────────────────────────┐
│ 3. Send Auth Message                     │
│    {                                     │
│      "type": "auth",                     │
│      "token": "eyJhbGc..."              │
│    }                                     │
└────────────┬─────────────────────────────┘
             │
             ▼
┌──────────────────────────────────────────┐
│ 4. Orchestrator Verifies                 │
│    • Decode JWT                          │
│    • Verify signature                    │
│    • Check expiration                    │
│    • Extract deviceId & capabilities     │
└────────────┬─────────────────────────────┘
             │
        ┌────┴────┐
        │         │
    Valid?    Invalid?
        │         │
        ▼         ▼
┌─────────────┐  ┌──────────────┐
│ 5a. Success │  │ 5b. Reject   │
│ {           │  │ {            │
│  "type":    │  │  "type":     │
│  "auth_     │  │  "auth_      │
│   success"  │  │   failed"    │
│ }           │  │ }            │
│             │  │              │
│ Register    │  │ Close        │
│ device      │  │ connection   │
└─────┬───────┘  └──────────────┘
      │
      ▼
┌──────────────────────────────────────────┐
│ 6. Start Heartbeat Loop                  │
│    Every 30 seconds:                     │
│    {                                     │
│      "type": "heartbeat",                │
│      "deviceId": "my-laptop",            │
│      "ts": 1699160000,                   │
│      "capabilities": [...]               │
│    }                                     │
└──────────────────────────────────────────┘
```

## Security Layers

```
┌────────────────────────────────────────────────┐
│  Layer 1: Network Security                     │
│  ┌──────────────────────────────────────────┐ │
│  │ • TLS/SSL encryption (optional)          │ │
│  │ • Firewall rules (block external)        │ │
│  │ • VPN for remote access                  │ │
│  └──────────────────────────────────────────┘ │
└────────────────┬───────────────────────────────┘
                 │
┌────────────────▼───────────────────────────────┐
│  Layer 2: Authentication                       │
│  ┌──────────────────────────────────────────┐ │
│  │ • JWT tokens (signed)                    │ │
│  │ • Token expiration (1h user, 7d device)  │ │
│  │ • Token revocation                       │ │
│  └──────────────────────────────────────────┘ │
└────────────────┬───────────────────────────────┘
                 │
┌────────────────▼───────────────────────────────┐
│  Layer 3: Authorization                        │
│  ┌──────────────────────────────────────────┐ │
│  │ • Capability-based permissions           │ │
│  │ • Device-specific capabilities           │ │
│  │ • User vs device tokens                  │ │
│  └──────────────────────────────────────────┘ │
└────────────────┬───────────────────────────────┘
                 │
┌────────────────▼───────────────────────────────┐
│  Layer 4: Input Validation                     │
│  ┌──────────────────────────────────────────┐ │
│  │ • Schema validation                      │ │
│  │ • Type checking                          │ │
│  │ • Range validation                       │ │
│  │ • Pattern matching                       │ │
│  └──────────────────────────────────────────┘ │
└────────────────┬───────────────────────────────┘
                 │
┌────────────────▼───────────────────────────────┐
│  Layer 5: Execution Control                    │
│  ┌──────────────────────────────────────────┐ │
│  │ • Application whitelist                  │ │
│  │ • Path blacklist                         │ │
│  │ • Confirmation for sensitive commands    │ │
│  │ • Command timeout (30s)                  │ │
│  └──────────────────────────────────────────┘ │
└────────────────┬───────────────────────────────┘
                 │
┌────────────────▼───────────────────────────────┐
│  Layer 6: Audit & Monitoring                   │
│  ┌──────────────────────────────────────────┐ │
│  │ • Immutable audit logs                   │ │
│  │ • All commands logged                    │ │
│  │ • User/device attribution                │ │
│  │ • Success/failure tracking               │ │
│  └──────────────────────────────────────────┘ │
└────────────────────────────────────────────────┘
```

## Data Structures

### Command Schema
```json
{
  "command_name": {
    "description": "What it does",
    "category": "web|system|mobile|...",
    "requiresConfirmation": true|false,
    "capabilities": ["required_capability"],
    "args": {
      "arg_name": {
        "type": "string|integer|...",
        "required": true|false,
        "pattern": "regex_pattern",
        "min": 0,
        "max": 100,
        "enum": ["option1", "option2"]
      }
    }
  }
}
```

### Device Token (JWT)
```json
{
  "id": "device-id",
  "capabilities": ["web_access", "app_launch"],
  "type": "device",
  "iat": 1699160000,
  "exp": 1699764800
}
```

### Command Packet (WebSocket)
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

### Audit Log Entry
```json
{
  "user": "admin-user",
  "deviceId": "my-laptop",
  "command": "open_url",
  "args": {"url": "https://example.com"},
  "originalText": "open google",
  "parsedCommand": "open_url",
  "result": "success",
  "timestamp": 1699160000000,
  "date": "2023-11-05T12:00:00.000Z"
}
```

## State Management

```
Orchestrator State:
├── devices: Map<deviceId, DeviceInfo>
│   └── DeviceInfo:
│       ├── id: string
│       ├── ws: WebSocket
│       ├── capabilities: string[]
│       ├── status: "online" | "busy" | "offline"
│       ├── connectedAt: timestamp
│       ├── lastHeartbeat: timestamp
│       └── pendingCommands: Map<cmdId, Promise>
│
├── validTokens: Map<token, TokenInfo>
│   └── TokenInfo:
│       ├── userId/deviceId: string
│       ├── capabilities: string[]
│       └── createdAt: timestamp
│
└── pendingConfirmations: Map<confirmId, CommandInfo>
    └── CommandInfo:
        ├── deviceId: string
        ├── commandName: string
        ├── args: object
        ├── user: UserInfo
        └── timestamp: timestamp

Agent State:
├── connected: boolean
├── authenticated: boolean
├── deviceId: string
├── ws: WebSocket
└── runningCommands: Set<commandId>
```

## Timing Diagrams

### Normal Command (Success)
```
User       UI        Orchestrator    Agent       Device
 │          │              │           │            │
 │─Click───>│              │           │            │
 │          │─HTTP POST───>│           │            │
 │          │              │─WS Send──>│            │
 │          │              │           │─Execute───>│
 │          │              │           │<─Result────│
 │          │              │<─WS Reply─│            │
 │          │<─HTTP 200────│           │            │
 │<─Show────│              │           │            │
 │          │              │           │            │
Total: ~100-500ms
```

### Command with Confirmation
```
User       UI        Orchestrator
 │          │              │
 │─Click───>│              │
 │          │─HTTP POST───>│
 │          │<─Confirm ID──│
 │<─Prompt──│              │
 │          │              │
 │─Confirm─>│              │
 │          │─HTTP POST───>│
 │          │  /confirm    │
 │          │<─Execute─────│
 │<─Result──│              │
```

### Heartbeat Timeout
```
Agent                 Orchestrator
  │                         │
  │────Heartbeat───────────>│ t=0s
  │<───Ack──────────────────│
  │                         │
  │────Heartbeat───────────>│ t=30s
  │<───Ack──────────────────│
  │                         │
  │                         │ t=60s (missed)
  │                         │
  │                         │ t=90s (timeout!)
  │                         │─Disconnect─┐
  │<────Close───────────────│            │
  │                         │            │
  └─Reconnect──────────────>│            │
```

---

**This visual guide shows the complete system architecture and data flow.**

For detailed implementation, see:
- [ARCHITECTURE.md](ARCHITECTURE.md) - Technical details
- [QUICK_START.md](QUICK_START.md) - Getting started
- [API.md](API.md) - API reference
