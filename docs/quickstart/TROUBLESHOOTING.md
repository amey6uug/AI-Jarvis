# Troubleshooting Guide

Common issues and solutions for Jarvis Next Gen AI.

## Installation Issues

### "npm install" fails

**Symptoms:** Errors during `npm install` in orchestrator

**Solutions:**
1. Update npm: `npm install -g npm@latest`
2. Clear cache: `npm cache clean --force`
3. Delete `node_modules` and `package-lock.json`, try again
4. Check Node.js version: `node --version` (must be 18+)

### "pip install" fails

**Symptoms:** Errors during `pip install -r requirements.txt`

**Solutions:**
1. Update pip: `python -m pip install --upgrade pip`
2. Install Visual C++ Build Tools (Windows): [Download](https://visualstudio.microsoft.com/visual-cpp-build-tools/)
3. Try installing packages individually to identify problem package
4. Use virtual environment: `python -m venv venv`

### Python import errors

**Symptoms:** `ImportError: No module named 'yaml'`

**Solutions:**
1. Activate virtual environment:
   - Windows: `venv\Scripts\activate`
   - macOS/Linux: `source venv/bin/activate`
2. Verify installation: `pip list`
3. Reinstall requirements: `pip install -r requirements.txt`

## Connection Issues

### Agent can't connect to orchestrator

**Symptoms:** "Failed to connect to orchestrator"

**Solutions:**
1. **Check orchestrator is running:**
   ```powershell
   # Check if port 3000 is listening
   netstat -an | findstr 3000
   ```

2. **Verify URL in agent config:**
   ```yaml
   orchestrator:
     url: "ws://localhost:3000"  # Must match orchestrator
   ```

3. **Check firewall:**
   - Windows: Allow Node.js through firewall
   - Linux: `sudo ufw allow 3000`

4. **Try different port:**
   - Edit `orchestrator/config/config.json`: `"port": 8080`
   - Update agent `config.yaml`: `url: "ws://localhost:8080"`

### Authentication failed

**Symptoms:** "Authentication failed: Invalid token"

**Solutions:**
1. **Regenerate device token:**
   ```bash
   cd orchestrator
   node scripts/generate-token.js my-laptop
   ```

2. **Update agent config:**
   - Copy new token to `agent/config.yaml`
   - Make sure no extra spaces or line breaks

3. **Check JWT secret matches:**
   - Orchestrator and agent must use same secret
   - Don't change `jwtSecret` after generating tokens

4. **Verify token hasn't expired:**
   - Device tokens expire after 7 days by default
   - Generate new token if expired

### WebSocket connection drops

**Symptoms:** Agent keeps disconnecting

**Solutions:**
1. **Check network stability:**
   - Ping orchestrator: `ping localhost`
   - Check for packet loss

2. **Increase timeouts:**
   ```yaml
   # agent/config.yaml
   orchestrator:
     reconnect_interval: 10  # Increase from 5
   ```

3. **Check system resources:**
   - High CPU/RAM usage can cause timeouts
   - Close unnecessary programs

4. **Review logs:**
   - Orchestrator: `orchestrator/logs/error.log`
   - Agent: `agent/logs/agent.log`

## Command Execution Issues

### Commands timeout

**Symptoms:** "Command timeout" error

**Solutions:**
1. **Increase timeout:**
   ```yaml
   # agent/config.yaml
   performance:
     command_timeout: 60  # Increase from 30
   ```

2. **Check agent responsiveness:**
   - Look at CPU usage
   - Restart agent if frozen

3. **Reduce concurrent commands:**
   ```yaml
   performance:
     max_concurrent_commands: 1  # Reduce from 3
   ```

### "Device lacks required capability"

**Symptoms:** Command fails with capability error

**Solutions:**
1. **Check device capabilities:**
   - View in web UI or call `/api/devices`

2. **Update device token with needed capability:**
   ```bash
   node scripts/generate-token.js my-laptop web_access,app_launch,screen_capture,keyboard_control
   ```

3. **Update agent config:**
   ```yaml
   device:
     capabilities:
       - web_access
       - app_launch
       - keyboard_control  # Add missing capability
   ```

### "App not in whitelist"

**Symptoms:** `run_app` fails with permission error

**Solutions:**
1. **Add app to whitelist:**
   ```yaml
   # agent/config.yaml
   security:
     whitelist_apps:
       - notepad
       - chrome
       - myapp.exe  # Add your app
   ```

2. **Use full path if needed:**
   ```yaml
   whitelist_apps:
     - "C:\\Program Files\\MyApp\\myapp.exe"
   ```

3. **Restart agent** after config changes

### Screenshot fails or is too large

**Symptoms:** "Screenshot too large" or memory errors

**Solutions:**
1. **Reduce screenshot quality:**
   ```yaml
   # agent/config.yaml
   performance:
     screenshot_quality: 70  # Reduce from 85
   ```

2. **Increase size limit:**
   ```yaml
   security:
     max_screenshot_size: 10485760  # 10MB (from 5MB)
   ```

3. **Check screen resolution:**
   - Lower resolution = smaller screenshots
   - Use `region: "window"` instead of `region: "full"`

## Voice Recognition Issues

### Voice not working in browser

**Symptoms:** Microphone button doesn't work

**Solutions:**
1. **Use supported browser:**
   - ✅ Chrome/Edge (recommended)
   - ✅ Safari (limited)
   - ❌ Firefox (not supported)

2. **Grant microphone permission:**
   - Browser will prompt on first use
   - Check browser settings if blocked

3. **Use HTTPS or localhost:**
   - Web Speech API requires secure context
   - `http://localhost` works
   - `http://192.168.x.x` may not work (use HTTPS)

4. **Check system microphone:**
   - Windows: Settings > Privacy > Microphone
   - macOS: System Preferences > Security > Microphone

### LLM intent parsing fails

**Symptoms:** Natural language commands don't work

**Solutions:**
1. **Add OpenAI API key:**
   ```json
   // orchestrator/config/config.json
   {
     "llm": {
       "apiKey": "sk-your-key-here"
     }
   }
   ```

2. **Use rule-based fallback:**
   ```json
   {
     "llm": {
       "localFallback": true
     }
   }
   ```

3. **Use structured commands instead:**
   - Go to Commands tab in UI
   - Select command from dropdown

4. **Check OpenAI API status:**
   - https://status.openai.com/

## UI Issues

### Web UI not loading

**Symptoms:** "Cannot GET /" or blank page

**Solutions:**
1. **Check orchestrator is running:**
   - Look for "Jarvis Orchestrator running on localhost:3000"

2. **Verify port:**
   - Try `http://localhost:3000` explicitly

3. **Clear browser cache:**
   - Ctrl+Shift+Delete
   - Clear all cache

4. **Check browser console:**
   - F12 > Console tab
   - Look for errors

### "Device not found" in UI

**Symptoms:** No devices shown in UI

**Solutions:**
1. **Verify agent is running and connected:**
   - Check agent logs: `agent/logs/agent.log`
   - Look for "Authentication successful"

2. **Refresh the page:**
   - F5 or Ctrl+R

3. **Check network tab:**
   - F12 > Network
   - Look for failed `/api/devices` requests

4. **Verify user token:**
   - Regenerate user token if needed
   - Clear browser localStorage: `localStorage.clear()`

### Token prompts repeatedly

**Symptoms:** Browser keeps asking for token

**Solutions:**
1. **Check browser localStorage:**
   - F12 > Application > Local Storage
   - Should see `jarvis_token`

2. **Disable private/incognito mode:**
   - LocalStorage doesn't persist in private mode

3. **Check browser extensions:**
   - Some extensions block localStorage
   - Try disabling extensions

## Performance Issues

### High CPU usage

**Symptoms:** Agent or orchestrator uses too much CPU

**Solutions:**
1. **Reduce heartbeat frequency:**
   ```yaml
   # agent/config.yaml
   orchestrator:
     heartbeat_interval: 60  # Increase from 30
   ```

2. **Limit concurrent commands:**
   ```yaml
   performance:
     max_concurrent_commands: 1
   ```

3. **Check for infinite loops:**
   - Review logs for repeating errors
   - Restart services

### High memory usage

**Symptoms:** Agent or orchestrator uses too much RAM

**Solutions:**
1. **Restart services regularly:**
   - Set up automatic restart
   - Use process manager (PM2)

2. **Reduce log verbosity:**
   ```yaml
   logging:
     level: WARNING  # Change from INFO/DEBUG
   ```

3. **Rotate logs more frequently:**
   - Clear old logs manually
   - Set up log rotation

## Platform-Specific Issues

### Windows: pywin32 import errors

**Symptoms:** "ImportError: DLL load failed"

**Solutions:**
1. Install Visual C++ Redistributable
2. Reinstall pywin32: `pip install --upgrade pywin32`
3. Run post-install: `python -m pywin32_postinstall -install`

### macOS: Permission errors

**Symptoms:** "Operation not permitted"

**Solutions:**
1. Grant Accessibility permissions:
   - System Preferences > Security & Privacy > Privacy
   - Accessibility > Add Terminal/Python

2. Grant Screen Recording permission:
   - Same path > Screen Recording

### Linux: X11 errors

**Symptoms:** "Can't open display"

**Solutions:**
1. Install X11 dependencies: `sudo apt-get install python3-xlib`
2. Set DISPLAY: `export DISPLAY=:0`
3. Run with X11 forwarding if using SSH: `ssh -X`

## Still Having Issues?

1. **Check logs:**
   - Orchestrator: `orchestrator/logs/combined.log`
   - Agent: `agent/logs/agent.log`
   - Audit: `orchestrator/logs/audit.json`

2. **Enable debug logging:**
   ```yaml
   # agent/config.yaml
   logging:
     level: DEBUG
   ```
   ```json
   // orchestrator/config/config.json (env var)
   LOG_LEVEL=debug npm start
   ```

3. **Test with minimal config:**
   - Use default config files
   - Try simple commands first (e.g., `get_system_info`)

4. **Verify environment:**
   - Node.js version: `node --version` (18+)
   - Python version: `python --version` (3.9+)
   - OS version and architecture

5. **Fresh installation:**
   - Delete all `node_modules`, `venv`, logs
   - Re-run setup script
   - Regenerate all tokens

---

If you're still stuck, please check:
- README.md
- docs/QUICK_START.md
- docs/SECURITY.md
- docs/ARCHITECTURE.md
