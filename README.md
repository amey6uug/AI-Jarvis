# Jarvis Next Gen AI - Cross-Device Control System

A secure, local-first AI assistant that controls your laptop and mobile devices through voice and text commands.

[![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/yourusername/AI-Jarvis/blob/main/Jarvis_NextGen_Colab.ipynb)

## 🌍 UN SDG Goals Alignment

This project actively contributes to:
- **SDG 9**: Industry, Innovation, and Infrastructure
- **SDG 10**: Reduced Inequalities (Accessibility for people with disabilities)
- **SDG 11**: Sustainable Cities and Communities
- **SDG 8**: Decent Work and Economic Growth

📊 [View Full SDG Alignment Report](docs/SDG-ALIGNMENT.md)

## 🚀 Features

- **Voice Control**: Natural language processing with LLM-powered intent mapping
- **Multi-Device**: Control laptop (Windows/macOS/Linux) and Android devices
- **Security First**: End-to-end encryption, JWT authentication, capability-based permissions
- **Local-First**: Runs on your network, no cloud dependency (optional OpenAI integration)
- **Audit Logs**: Complete command history with timestamps
- **Safe Execution**: Confirmation required for sensitive operations

## 📁 Project Structure

```
jarvis-next-gen/
├── orchestrator/       # Node.js WebSocket server + LLM integration
│   ├── src/
│   ├── config/
│   └── package.json
├── agent/             # Python cross-platform device agent
│   ├── src/
│   ├── requirements.txt
│   └── config.yaml
├── mobile/            # Android agent (Kotlin)
│   └── android/
├── ui/                # Web-based control interface
│   ├── public/
│   └── src/
├── shared/            # Shared schemas and types
│   └── command-schema.json
└── docs/              # Documentation
```

## 🛠️ Tech Stack

- **Orchestrator**: Node.js + Express + WebSocket
- **Agent**: Python 3.9+ with cross-platform automation
- **NLP**: OpenAI API / Local LLM (configurable)
- **Voice**: Web Speech API + Azure/Google TTS
- **Security**: JWT, TLS, end-to-end encryption
- **Mobile**: Kotlin for Android

## 🚦 Quick Start

### Try it in Google Colab (No Installation Required!)

[![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/yourusername/jarvis-next-gen-ai/blob/main/Jarvis_NextGen_Colab.ipynb)

Perfect for demos, testing, and learning! See [Colab Quick Start Guide](docs/COLAB-QUICKSTART.md)

### Local Installation Prerequisites

- Node.js 18+ and npm
- Python 3.9+
- OpenAI API key (optional, for LLM features)

### 1. Install Orchestrator

```bash
cd orchestrator
npm install
cp config/config.example.json config/config.json
# Edit config.json with your settings
npm start
```

### 2. Install Device Agent

```bash
cd agent
pip install -r requirements.txt
cp config.example.yaml config.yaml
# Edit config.yaml with orchestrator URL and device token
python src/main.py
```

### 3. Access Web UI

Open `http://localhost:3000` in your browser

## 🔐 Security Setup

1. **Generate Device Tokens**: Use the admin UI or CLI tool
2. **Configure Capabilities**: Set allowed commands per device
3. **Enable TLS**: Use provided certificate generation script
4. **Set Confirmation Rules**: Mark sensitive commands for approval

See [Security Guide](docs/SECURITY.md) for detailed setup.

## 📱 Supported Commands

### Laptop Commands
- `open_url` - Open URLs in default browser
- `run_app` - Launch applications (whitelist only)
- `screenshot` - Capture screen
- `type_text` - Simulate keyboard input
- `system_notification` - Show notifications
- `file_info` - Get file metadata

### Android Commands
- `open_app` - Launch app by package name
- `send_notification` - Push notifications
- `get_battery` - Battery status
- `set_volume` - Adjust volume

See [Command Reference](docs/COMMANDS.md) for complete list.

## 🗺️ Development Roadmap

- [x] **Sprint 1**: Basic orchestrator + agent communication
- [x] **Sprint 2**: Voice interface + LLM intent mapping
- [ ] **Sprint 3**: Android agent + mobile controls
- [ ] **Sprint 4**: Security hardening + production deploy

## 📖 Documentation

- [Quick Start Guide](docs/quickstart/QUICK_START.md)
- [Google Colab Setup](docs/COLAB-QUICKSTART.md) ⭐ NEW!
- [Architecture Overview](docs/architecture/ARCHITECTURE.md)
- [Security Guide](docs/security/SECURITY.md)
- [Command Reference](docs/api/COMMANDS.md)
- [API Documentation](docs/api/API.md)
- [UN SDG Alignment](docs/SDG-ALIGNMENT.md) 🌍 NEW!
- [Troubleshooting](docs/quickstart/TROUBLESHOOTING.md)

## 🤝 Contributing

This is a personal project. Feel free to fork and customize for your needs.

## ⚠️ Safety Notice

This system can control your devices. Always:
- Keep tokens secure
- Review audit logs
- Use confirmation for dangerous commands
- Never expose orchestrator to public internet without VPN
- Regularly rotate tokens

## 📄 License

MIT License - See LICENSE file for details

## 🆘 Troubleshooting

See [Troubleshooting Guide](docs/TROUBLESHOOTING.md)

---

**Built with security and privacy in mind. Your data stays on your devices.**
