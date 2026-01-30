#!/bin/bash
# Jarvis Next Gen AI - Google Colab Quick Deploy Script

echo "🚀 Jarvis Next Gen AI - Colab Deployment"
echo "========================================"
echo ""

# Check if running in Colab
if [ ! -d "/content" ]; then
    echo "⚠️  This script is designed for Google Colab environment"
    echo "For local installation, use setup.ps1 or setup-windows.ps1"
    exit 1
fi

echo "✅ Colab environment detected"
echo ""

# Step 1: Update system packages
echo "📦 Updating system packages..."
apt-get update -qq
apt-get install -y -qq curl wget git tree > /dev/null 2>&1

# Step 2: Install Node.js
echo "📦 Installing Node.js 18.x..."
curl -fsSL https://deb.nodesource.com/setup_18.x | bash - > /dev/null 2>&1
apt-get install -y -qq nodejs > /dev/null 2>&1

echo "✅ Node.js $(node --version) installed"
echo "✅ npm $(npm --version) installed"

# Step 3: Install Python dependencies
echo "📦 Installing Python dependencies..."
cd /content/jarvis-next-gen-ai/agent
pip install -q -r requirements.txt
pip install -q pyngrok nest_asyncio python-dotenv

echo "✅ Python dependencies installed"

# Step 4: Install Orchestrator dependencies
echo "📦 Installing Orchestrator dependencies..."
cd /content/jarvis-next-gen-ai/orchestrator
npm install --silent > /dev/null 2>&1

echo "✅ Orchestrator dependencies installed"

# Step 5: Create configuration files
echo "🔧 Creating configuration files..."

# Orchestrator config
cat > /content/jarvis-next-gen-ai/orchestrator/config/config.json << 'EOF'
{
  "server": {
    "port": 3000,
    "host": "0.0.0.0"
  },
  "security": {
    "jwtSecret": "REPLACE_WITH_RANDOM_UUID",
    "requireConfirmation": ["run_app", "type_text"]
  },
  "llm": {
    "provider": "openai",
    "apiKey": "",
    "model": "gpt-4",
    "fallbackToRules": true
  },
  "rateLimit": {
    "windowMs": 60000,
    "maxRequests": 100
  }
}
EOF

# Agent config
cat > /content/jarvis-next-gen-ai/agent/config.yaml << 'EOF'
orchestrator:
  url: ws://localhost:3000
  reconnect_interval: 5

device:
  id: colab-agent-demo
  type: laptop
  name: Colab Agent
  token: demo-token-12345

capabilities:
  - open_url
  - screenshot
  - system_notification
  - get_system_info
  - file_info

security:
  allowed_apps:
    - chrome
    - firefox
  blacklisted_paths:
    - /root
    - /etc

logging:
  level: info
  audit_enabled: true
EOF

echo "✅ Configuration files created"

# Step 6: Display next steps
echo ""
echo "=========================================="
echo "✅ Setup Complete!"
echo "=========================================="
echo ""
echo "📝 Next Steps:"
echo ""
echo "1. Add your secrets in Colab:"
echo "   - OPENAI_API_KEY (optional)"
echo "   - NGROK_AUTH_TOKEN (get free at ngrok.com)"
echo ""
echo "2. Start the orchestrator:"
echo "   cd /content/jarvis-next-gen-ai/orchestrator"
echo "   npm start &"
echo ""
echo "3. Create ngrok tunnel:"
echo "   ngrok http 3000"
echo ""
echo "4. Access the UI at the ngrok URL"
echo ""
echo "📚 Documentation:"
echo "   - Colab Guide: docs/COLAB-QUICKSTART.md"
echo "   - SDG Alignment: docs/SDG-ALIGNMENT.md"
echo ""
echo "🌍 This project supports UN SDG Goals 9, 10, 11, and 8"
echo ""
