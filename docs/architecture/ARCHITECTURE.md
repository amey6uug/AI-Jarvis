# Architecture Overview - Jarvis Next Gen AI

## System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         USER                                 │
│                                                              │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐             │
│  │  Voice   │    │   Text   │    │  Mobile  │             │
│  │Interface │    │    UI    │    │   App    │             │
│  └─────┬────┘    └─────┬────┘    └─────┬────┘             │
└────────┼───────────────┼───────────────┼───────────────────┘
         │               │               │
         └───────────────┴───────────────┘
                         │
         ┌───────────────▼──────────────┐
         │   ORCHESTRATOR (Node.js)      │
         │                               │
         │  ┌──────────────────────┐    │
         │  │   HTTP/WS Server     │    │
         │  └──────────┬───────────┘    │
         │             │                 │
         │  ┌──────────▼───────────┐    │
         │  │   Command Router     │    │
         │  │  - Validation        │    │
         │  │  - Authorization     │    │
         │  │  - Confirmation      │    │
         │  └──────────┬───────────┘    │
         │             │                 │
         │  ┌──────────▼───────────┐    │
         │  │   Intent Parser      │    │
         │  │  - NLP (LLM)         │    │
         │  │  - Rule-based        │    │
         │  └──────────┬───────────┘    │
         │             │                 │
         │  ┌──────────▼───────────┐    │
         │  │   Device Manager     │    │
         │  │  - WebSocket Conns   │    │
         │  │  - Heartbeat Monitor │    │
         │  └──────────┬───────────┘    │
         │             │                 │
         │  ┌──────────▼───────────┐    │
         │  │   Audit Logger       │    │
         │  └──────────────────────┘    │
         └───────────────┬───────────────┘
                         │ WebSocket (TLS)
         ┌───────────────┴───────────────┐
         │                               │
    ┌────▼────┐                    ┌────▼────┐
    │ AGENT 1 │                    │ AGENT 2 │
    │(Laptop) │                    │ (Phone) │
    │         │                    │         │
    │ ┌─────┐ │                    │ ┌─────┐ │
    │ │ WS  │ │                    │ │ WS  │ │
    │ │Client│ │                   │ │Client│ │
    │ └──┬──┘ │                    │ └──┬──┘ │
    │    │    │                    │    │    │
    │ ┌──▼──┐ │                    │ ┌──▼──┐ │
    │ │Cmd  │ │                    │ │Cmd  │ │
    │ │Exec │ │                    │ │Exec │ │
    │ └─────┘ │                    │ └─────┘ │
    └─────────┘                    └─────────┘
```

## Component Details

### 1. Orchestrator (Node.js)

**Purpose:** Central brain that routes commands and manages devices.

**Key Modules:**
- `index.js` - Main server setup
- `device-manager.js` - WebSocket connections, heartbeats
- `command-router.js` - Command validation, routing
- `intent-parser.js` - Natural language → structured commands
- `audit-logger.js` - Immutable audit trail
- `auth.js` - JWT authentication

**Responsibilities:**
- Accept WebSocket connections from devices
- Authenticate devices via JWT tokens
- Parse natural language into structured commands
- Route commands to appropriate devices
- Handle confirmations for sensitive operations
- Log all activity for audit
- Provide HTTP API for user interfaces

**Technology:**
- Express.js (HTTP server)
- ws (WebSocket server)
- jsonwebtoken (JWT auth)
- axios (LLM API calls)
- winston (logging)

### 2. Device Agent (Python)

**Purpose:** Execute commands on the local device securely.

**Key Modules:**
- `main.py` - Entry point, lifecycle management
- `websocket_client.py` - WebSocket communication
- `command_executor.py` - Command execution logic
- `loader.py` - Configuration management
- `logger.py` - Structured logging

**Responsibilities:**
- Maintain persistent WebSocket connection to orchestrator
- Send heartbeat every 30 seconds
- Receive and validate commands
- Execute commands with security checks
- Return results or errors
- Handle reconnection on network failures

**Technology:**
- websocket-client (WebSocket)
- pyautogui (input automation)
- psutil (system info)
- pywin32/pyobjc (OS-specific automation)

### 3. Web UI

**Purpose:** User interface for controlling devices.

**Features:**
- Device status display
- Voice command input (Web Speech API)
- Text command input (natural language)
- Structured command builder
- Real-time result display

**Technology:**
- Vanilla JavaScript
- Web Speech API
- Fetch API for HTTP requests

### 4. Shared Schemas

**command-schema.json:**
Defines all available commands, arguments, validation rules, and required capabilities.

## Data Flow

### Command Execution Flow

```
1. User Input (Voice/Text/UI)
   │
   ▼
2. Intent Parsing (if natural language)
   │ - LLM or rule-based
   │ - Extract command + arguments
   │
   ▼
3. Validation
   │ - Command exists?
   │ - Arguments valid?
   │ - Device has capabilities?
   │
   ▼
4. Authorization Check
   │ - User token valid?
   │ - Device token valid?
   │
   ▼
5. Confirmation (if required)
   │ - Generate confirmation ID
   │ - Wait for user approval
   │
   ▼
6. Route to Device
   │ - Send via WebSocket
   │ - Wait for response (timeout: 30s)
   │
   ▼
7. Execute on Device
   │ - Security checks (whitelist/blacklist)
   │ - Execute command
   │ - Capture result
   │
   ▼
8. Return Result
   │ - Send back via WebSocket
   │ - Orchestrator forwards to user
   │
   ▼
9. Audit Log
   │ - Record command, user, device, result
   │ - Append to audit.json
```

### Authentication Flow

```
Device Startup:
1. Agent reads token from config.yaml
2. Connects to orchestrator WebSocket
3. Sends auth message: { type: 'auth', token: '...' }
4. Orchestrator verifies JWT signature
5. Checks token type = 'device'
6. Extracts deviceId and capabilities
7. Registers device in DeviceManager
8. Sends auth_success message
9. Agent starts heartbeat loop

User API Request:
1. User sends HTTP request with Authorization header
2. Middleware extracts Bearer token
3. Verifies JWT signature
4. Checks token type = 'user'
5. Attaches user info to request
6. Proceeds to route handler
```

### Heartbeat Flow

```
Agent (every 30s):
  │
  ├─> Send: { type: 'heartbeat', deviceId: '...', ts: ..., capabilities: [...] }
  │
Orchestrator:
  │
  ├─> Receive heartbeat
  ├─> Update device.lastHeartbeat = now
  ├─> Send: { type: 'heartbeat_ack', timestamp: ... }
  │
Background Monitor (every 30s):
  │
  ├─> For each device:
  │   ├─> If (now - lastHeartbeat) > 90s:
  │   │   ├─> Close WebSocket
  │   │   └─> Unregister device
```

## Security Architecture

### Defense in Depth

```
Layer 1: Network
├─ TLS encryption (optional but recommended)
├─ Firewall rules (block external access)
└─ VPN for remote access

Layer 2: Authentication
├─ JWT tokens with expiry
├─ Separate device and user tokens
└─ Token revocation support

Layer 3: Authorization
├─ Capability-based permissions
├─ Per-device capability list
└─ User vs device token types

Layer 4: Validation
├─ Command schema validation
├─ Argument type/range checking
├─ Pattern matching (URLs, paths)
└─ Length limits

Layer 5: Execution
├─ Application whitelist
├─ Path blacklist
├─ Confirmation for sensitive commands
└─ Command timeout

Layer 6: Audit
├─ Immutable logs
├─ Full command history
└─ User/device attribution
```

## Scalability Considerations

### Current Design (Single Instance)

- **Devices:** Up to 10-50 concurrent (WebSocket limit)
- **Commands:** ~100 req/min (rate limited)
- **Deployment:** Single machine, local network

### Future Scaling Options

1. **Horizontal Scaling:**
   - Load balancer in front of multiple orchestrators
   - Redis for shared state (connected devices)
   - Sticky sessions for WebSocket connections

2. **Database:**
   - Replace in-memory stores with PostgreSQL/MongoDB
   - Persistent audit logs
   - Device registry

3. **Message Queue:**
   - Use RabbitMQ/Redis for async command processing
   - Retry failed commands
   - Priority queues

4. **Microservices:**
   - Separate intent parser service
   - Dedicated audit service
   - Device gateway service

## Extension Points

### Adding New Commands

1. Update `shared/command-schema.json`
2. Add handler in `agent/src/services/command_executor.py`
3. Add capability if needed
4. Update UI with new option
5. Test and deploy

### Adding New Platforms

1. Create new agent implementation (Android/iOS)
2. Implement WebSocket client
3. Implement platform-specific command executor
4. Use same command schema
5. Connect to existing orchestrator

### Custom Intent Parsing

1. Implement custom parser in `orchestrator/src/services/intent-parser.js`
2. Add to `parseWithRules()` method
3. Or use your own LLM API

### Custom Authentication

1. Replace JWT in `orchestrator/src/middleware/auth.js`
2. Implement OAuth2/SAML/etc.
3. Update device authentication flow

## Technology Choices

### Why Node.js for Orchestrator?

- ✅ Excellent WebSocket support
- ✅ Fast, event-driven architecture
- ✅ Large ecosystem (Express, ws, JWT)
- ✅ Easy to deploy

### Why Python for Agent?

- ✅ Excellent automation libraries
- ✅ Cross-platform (Windows/macOS/Linux)
- ✅ pyautogui, psutil, pywin32
- ✅ Easy to script and extend

### Why WebSockets?

- ✅ Persistent connection (low latency)
- ✅ Bi-directional communication
- ✅ Works behind NAT (agent initiates)
- ✅ Built-in heartbeat support

### Why JWT?

- ✅ Stateless authentication
- ✅ Self-contained (no DB lookup)
- ✅ Includes capabilities
- ✅ Standard and secure

## Performance Characteristics

### Latency

- **Command routing:** <10ms
- **Intent parsing (LLM):** 500-2000ms
- **Intent parsing (rules):** <5ms
- **WebSocket round-trip:** 10-50ms
- **Command execution:** Varies (100ms-5s)

### Throughput

- **Commands/second:** 10-50 (per device)
- **Concurrent commands:** 3 per device
- **Max devices:** 10-50 (single orchestrator)

### Resource Usage

- **Orchestrator:** ~50-100 MB RAM
- **Agent:** ~30-80 MB RAM
- **Network:** <1 KB/command (excluding screenshots)

---

This architecture prioritizes **security, simplicity, and extensibility** while remaining practical for personal use.
