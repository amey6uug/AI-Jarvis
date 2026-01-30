# Quick Start Guide - Jarvis Next Gen AI

This guide will get you up and running with Jarvis in under 10 minutes.

## Prerequisites

- **Node.js 18+** - [Download here](https://nodejs.org/)
- **Python 3.9+** - [Download here](https://www.python.org/downloads/)
- **Git** (optional)

## Step 1: Setup Orchestrator (2 minutes)

```bash
# Navigate to orchestrator directory
cd orchestrator

# Install dependencies
npm install

# Copy configuration
cp config/config.example.json config/config.json

# (Optional) Edit config.json to add OpenAI API key for LLM features
# notepad config/config.json  # Windows
# nano config/config.json     # macOS/Linux

# Start the orchestrator
npm start
```

You should see:
```
Jarvis Orchestrator running on localhost:3000
```

## Step 2: Generate Device Token (1 minute)

Open a new terminal:

```bash
cd orchestrator
node scripts/generate-token.js my-laptop
```

Copy the generated token - you'll need it in Step 3.

## Step 3: Setup Device Agent (2 minutes)

Open a new terminal:

```bash
# Navigate to agent directory
cd agent

# Create virtual environment (recommended)
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Copy configuration
cp config.example.yaml config.yaml

# Edit config.yaml and paste your device token
# notepad config.yaml  # Windows
# nano config.yaml     # macOS/Linux
```

Update `config.yaml`:
```yaml
device:
  id: "my-laptop"
  token: "PASTE_YOUR_TOKEN_HERE"
```

## Step 4: Start the Agent (1 minute)

```bash
python src/main.py
```

You should see:
```
Starting Jarvis Agent...
Device ID: my-laptop
Connected to orchestrator
Authentication successful
```

## Step 5: Generate User Token (1 minute)

Open another terminal:

```bash
cd orchestrator
set MODE=user  # Windows
# OR
export MODE=user  # macOS/Linux

node scripts/generate-token.js my-user
```

Copy this token for the web UI.

## Step 6: Access Web Interface (1 minute)

1. Open your browser
2. Go to: `http://localhost:3000`
3. When prompted, paste your user token
4. You should see your device listed as "my-laptop"

## Step 7: Test Your First Command (2 minutes)

### Option A: Voice Command
1. Click the 🎤 Voice tab
2. Click the microphone button
3. Say: "Open google dot com"
4. Your browser should open Google!

### Option B: Text Command
1. Click the ⌨️ Text tab
2. Type: "take a screenshot"
3. Click "Send Command"
4. You'll receive a base64-encoded screenshot

### Option C: Structured Command
1. Click the 📋 Commands tab
2. Select "System Notification"
3. Fill in:
   - Title: "Hello"
   - Message: "Jarvis is working!"
4. Click "Execute"
5. You should see a system notification

## What's Next?

✅ **You're done!** Jarvis is now running and controlling your device.

### Next Steps:
- Read [SECURITY.md](SECURITY.md) to harden your setup
- Check [COMMANDS.md](COMMANDS.md) for all available commands
- Review [ARCHITECTURE.md](ARCHITECTURE.md) to understand how it works
- See [DEPLOYMENT.md](DEPLOYMENT.md) for production deployment

## Troubleshooting

### Orchestrator won't start
- Check if port 3000 is already in use
- Make sure Node.js 18+ is installed: `node --version`

### Agent won't connect
- Verify the orchestrator is running
- Check the device token in `config.yaml`
- Ensure the URL in `config.yaml` matches orchestrator address

### Voice not working
- Use Chrome/Edge (Safari has limited support)
- Check browser microphone permissions
- Make sure you're on `http://localhost` (not HTTPS for local dev)

### Commands not executing
- Check that device is showing as connected in web UI
- Verify device capabilities match the command requirements
- Look at agent logs: `agent/logs/agent.log`

## Common Issues

**"Authentication failed"**
- Regenerate device token
- Update `config.yaml` with new token
- Restart agent

**"Device not found"**
- Refresh the web page
- Check agent is running and connected
- Verify device ID matches

**"Command timeout"**
- Agent may be busy or frozen
- Restart the agent
- Check system resources

## Support

- Check logs:
  - Orchestrator: `orchestrator/logs/combined.log`
  - Agent: `agent/logs/agent.log`
  - Audit: `orchestrator/logs/audit.json`

- See [TROUBLESHOOTING.md](TROUBLESHOOTING.md) for detailed help

---

**🎉 Congratulations! You've successfully set up Jarvis Next Gen AI!**
