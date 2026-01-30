# 🚀 Jarvis Next Gen AI - Quick Start for Google Colab

## Running Jarvis in Google Colab

This guide helps you run the Jarvis Next Gen AI project in Google Colab for testing and demonstration purposes.

## 📓 Colab Notebook

**Main Notebook**: [`Jarvis_NextGen_Colab.ipynb`](../Jarvis_NextGen_Colab.ipynb)

[![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/yourusername/AI-Jarvis/blob/main/Jarvis_NextGen_Colab.ipynb)

## 🎯 What You Can Do in Colab

✅ **Available Features**:
- Run the orchestrator server
- Test API endpoints
- Send commands via REST API
- View system information
- Test voice/text command parsing
- Explore the codebase interactively

⚠️ **Limitations**:
- Limited system access (no real application launching)
- Cannot control physical devices
- No actual screenshots or keyboard input
- Best for demo/development/testing

## 📋 Prerequisites

### 1. Required Secrets (Add in Colab)
Navigate to: **🔑 Secrets** (key icon in left sidebar)

Add these secrets:
- `OPENAI_API_KEY` - Your OpenAI API key (optional, for LLM features)
- `NGROK_AUTH_TOKEN` - Free token from [ngrok.com](https://ngrok.com/)

### 2. Ngrok Setup
1. Sign up at [ngrok.com](https://ngrok.com/) (free)
2. Copy your auth token
3. Add to Colab secrets as `NGROK_AUTH_TOKEN`

## 🏃 Quick Start Steps

### Step 1: Open the Notebook
Click the "Open in Colab" badge above or upload `Jarvis_NextGen_Colab.ipynb` to Google Colab.

### Step 2: Add Your Secrets
Add required tokens to Colab Secrets (see Prerequisites above).

### Step 3: Run All Cells
Click: **Runtime → Run all** or press `Ctrl+F9`

The notebook will:
1. ✅ Clone the repository
2. ✅ Install Python dependencies
3. ✅ Install Node.js and npm
4. ✅ Configure environment
5. ✅ Start orchestrator server
6. ✅ Create public URL via ngrok
7. ✅ Display access information

### Step 4: Access the UI
After all cells run, you'll see:
```
✅ Orchestrator is running!
🌐 Public URL: https://xxxxx.ngrok.io
📱 WebSocket: wss://xxxxx.ngrok.io
🎨 Open the UI at: https://xxxxx.ngrok.io
```

Click the public URL to access the web interface!

## 🧪 Testing Commands

### Via Notebook
Use the demo cells in the notebook to send commands:

```python
# Get system info
send_command("get_system_info", {})

# Send notification
send_command("system_notification", {
    "title": "Test",
    "message": "Hello from Colab!"
})
```

### Via REST API
Use curl or any HTTP client:

```bash
curl -X POST https://your-ngrok-url.ngrok.io/api/command \
  -H "Content-Type: application/json" \
  -d '{
    "command": "get_system_info",
    "params": {},
    "deviceId": "colab-demo"
  }'
```

### Via Web UI
1. Open the ngrok public URL in browser
2. Use the voice or text interface
3. Type commands like: "get system information"

## 📊 Available Commands in Colab

| Command | Works in Colab? | Description |
|---------|----------------|-------------|
| `get_system_info` | ✅ Yes | Get system information |
| `open_url` | ⚠️ Limited | Opens in headless browser |
| `screenshot` | ❌ No | Requires display |
| `type_text` | ❌ No | No physical keyboard |
| `run_app` | ❌ No | Limited system access |
| `system_notification` | ✅ Yes | Server-side only |

## 🌍 SDG Goals Alignment

The notebook includes an SDG alignment dashboard showing how this project contributes to:

- **SDG 9**: Industry, Innovation, and Infrastructure
- **SDG 10**: Reduced Inequalities (Accessibility)
- **SDG 11**: Sustainable Cities and Communities
- **SDG 8**: Decent Work and Economic Growth

Run the SDG dashboard cell to see detailed metrics!

## 🔧 Configuration

### Orchestrator Config
Auto-generated in the notebook with these defaults:
```json
{
  "server": {
    "port": 3000,
    "host": "0.0.0.0"
  },
  "security": {
    "requireConfirmation": ["run_app", "type_text"]
  },
  "llm": {
    "provider": "openai",
    "fallbackToRules": true
  }
}
```

### Agent Config
Auto-generated with a unique device ID:
```yaml
device:
  id: colab-agent-xxxxxxxx
  type: laptop
  name: Colab Agent

capabilities:
  - open_url
  - screenshot
  - system_notification
  - get_system_info
```

## 🐛 Troubleshooting

### Issue: Ngrok tunnel won't start
**Solution**: 
1. Make sure you added `NGROK_AUTH_TOKEN` to Colab Secrets
2. Get free token at [ngrok.com](https://ngrok.com/)
3. Restart runtime and try again

### Issue: npm install fails
**Solution**:
```python
# Run this cell
!sudo apt-get update
!curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
!sudo apt-get install -y nodejs
```

### Issue: Port already in use
**Solution**:
```python
# Kill existing process
!kill $(lsof -t -i:3000)
# Then restart the server cell
```

### Issue: OpenAI API errors
**Solution**: 
- Add your `OPENAI_API_KEY` to Colab Secrets
- Or set `fallbackToRules: true` to use rule-based parsing (no API needed)

## 📱 Running Locally vs Colab

### Use Colab For:
- ✅ Quick demos and testing
- ✅ Learning the architecture
- ✅ Developing/debugging orchestrator
- ✅ API testing
- ✅ Public URL for mobile devices

### Use Local Setup For:
- ✅ Full functionality
- ✅ Actual device control
- ✅ Production use
- ✅ Mobile agent integration
- ✅ Better performance

## 🔐 Security Notes

### Colab Security:
- ⚠️ Ngrok URLs are public - anyone with link can access
- ⚠️ Don't expose sensitive data
- ⚠️ Use only for testing/demo
- ⚠️ Session ends when Colab runtime stops

### Production Security:
- ✅ Use TLS certificates
- ✅ Enable JWT authentication
- ✅ Set up proper firewalls
- ✅ Use environment variables
- See [Security Guide](../docs/security/SECURITY.md)

## 🚀 Next Steps

1. **Try the Demo**: Run all cells and explore the UI
2. **Read Documentation**: Check out [docs/](../docs/)
3. **Local Setup**: Follow [QUICKSTART-WINDOWS.md](quickstart/QUICKSTART-WINDOWS.md)
4. **Contribute**: Star ⭐ the repo and submit PRs
5. **Deploy**: Set up on your local machine for full features

## 📚 Additional Resources

- [Full Documentation](../docs/)
- [Architecture Guide](../docs/architecture/ARCHITECTURE.md)
- [API Reference](../docs/api/API.md)
- [SDG Alignment](../docs/SDG-ALIGNMENT.md)
- [Security Guide](../docs/security/SECURITY.md)

## 💡 Tips

1. **Save Your Work**: Download modified notebooks regularly
2. **Use GPU Runtime**: Not needed, but can speed up some operations
3. **Keep Session Active**: Colab disconnects after ~90 minutes of inactivity
4. **Monitor Logs**: Check cell outputs for errors
5. **Test Incrementally**: Run cells one by one first to understand flow

## 🤝 Support

- 📖 Documentation: `/docs`
- 🐛 Issues: GitHub Issues
- 💬 Discussions: GitHub Discussions
- 📧 Email: support@jarvisnextgen.ai

---

**Happy Hacking! 🚀**

*Jarvis Next Gen AI - Making technology accessible to all*
