// Configuration
const API_BASE = 'http://localhost:3000';
let selectedDevice = null;
let userToken = localStorage.getItem('jarvis_token');

// Voice recognition
let recognition = null;
if ('webkitSpeechRecognition' in window) {
    recognition = new webkitSpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadDevices();
    setInterval(loadDevices, 5000); // Refresh devices every 5s
    
    // Prompt for token if not set
    if (!userToken) {
        const token = prompt('Enter your user token:');
        if (token) {
            userToken = token;
            localStorage.setItem('jarvis_token', token);
        }
    }
});

// Tab switching
function switchTab(tab) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(tc => tc.classList.remove('active'));
    
    event.target.classList.add('active');
    document.getElementById(tab + 'Tab').classList.add('active');
}

// Load connected devices
async function loadDevices() {
    try {
        const response = await fetch(`${API_BASE}/api/devices`, {
            headers: {
                'Authorization': `Bearer ${userToken}`
            }
        });
        
        if (!response.ok) throw new Error('Failed to load devices');
        
        const data = await response.json();
        displayDevices(data.devices);
    } catch (error) {
        console.error('Error loading devices:', error);
    }
}

function displayDevices(devices) {
    const grid = document.getElementById('devicesGrid');
    
    if (!devices || devices.length === 0) {
        grid.innerHTML = '<div class="device-card"><div><span class="status-indicator"></span>No devices connected</div></div>';
        return;
    }
    
    grid.innerHTML = devices.map(device => `
        <div class="device-card ${selectedDevice === device.id ? 'selected' : ''}" 
             onclick="selectDevice('${device.id}')">
            <div><span class="status-indicator"></span>${device.id}</div>
            <div style="font-size: 12px; margin-top: 8px; opacity: 0.8;">
                ${device.capabilities.slice(0, 3).join(', ')}
            </div>
        </div>
    `).join('');
    
    // Auto-select first device
    if (!selectedDevice && devices.length > 0) {
        selectedDevice = devices[0].id;
    }
}

function selectDevice(deviceId) {
    selectedDevice = deviceId;
    loadDevices();
}

// Voice command
function startVoice() {
    if (!recognition) {
        alert('Speech recognition not supported in this browser');
        return;
    }
    
    const btn = document.getElementById('voiceBtn');
    const status = document.getElementById('voiceStatus');
    
    btn.classList.add('listening');
    status.textContent = 'Listening...';
    
    recognition.start();
    
    recognition.onresult = async (event) => {
        const transcript = event.results[0][0].transcript;
        status.textContent = `You said: "${transcript}"`;
        
        await sendCommand('/api/intent', { text: transcript, deviceId: selectedDevice }, 'voiceResult');
        
        btn.classList.remove('listening');
    };
    
    recognition.onerror = (event) => {
        status.textContent = `Error: ${event.error}`;
        btn.classList.remove('listening');
    };
    
    recognition.onend = () => {
        btn.classList.remove('listening');
        if (status.textContent === 'Listening...') {
            status.textContent = 'Click to speak';
        }
    };
}

// Text command
async function sendTextCommand() {
    const text = document.getElementById('commandText').value;
    if (!text) {
        alert('Please enter a command');
        return;
    }
    
    await sendCommand('/api/intent', { text, deviceId: selectedDevice }, 'textResult');
}

// Structured command
function updateCommandArgs() {
    const command = document.getElementById('commandSelect').value;
    const argsDiv = document.getElementById('commandArgs');
    
    const argTemplates = {
        'open_url': '<div class="input-group"><label>URL</label><input type="text" id="arg_url" placeholder="https://example.com"></div>',
        'run_app': '<div class="input-group"><label>App Name</label><input type="text" id="arg_app_name" placeholder="notepad"></div>',
        'screenshot': '<div class="input-group"><label>Region</label><select id="arg_region"><option value="full">Full Screen</option><option value="window">Window</option></select></div>',
        'type_text': '<div class="input-group"><label>Text</label><input type="text" id="arg_text" placeholder="Hello World"></div>',
        'system_notification': '<div class="input-group"><label>Title</label><input type="text" id="arg_title" placeholder="Notification Title"></div><div class="input-group"><label>Message</label><input type="text" id="arg_message" placeholder="Message text"></div>',
        'get_system_info': ''
    };
    
    argsDiv.innerHTML = argTemplates[command] || '';
}

async function sendStructuredCommand() {
    const command = document.getElementById('commandSelect').value;
    if (!command) {
        alert('Please select a command');
        return;
    }
    
    // Collect arguments
    const args = {};
    document.querySelectorAll('[id^="arg_"]').forEach(input => {
        const argName = input.id.replace('arg_', '');
        args[argName] = input.value;
    });
    
    await sendCommand('/api/command', { 
        deviceId: selectedDevice, 
        command, 
        args 
    }, 'commandResult');
}

// Send command to API
async function sendCommand(endpoint, payload, resultId) {
    if (!selectedDevice && endpoint !== '/api/intent') {
        alert('Please select a device first');
        return;
    }
    
    const resultDiv = document.getElementById(resultId);
    resultDiv.style.display = 'block';
    resultDiv.innerHTML = '<div style="text-align: center;">⏳ Executing...</div>';
    
    try {
        const response = await fetch(`${API_BASE}${endpoint}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${userToken}`
            },
            body: JSON.stringify(payload)
        });
        
        const data = await response.json();
        
        if (data.success) {
            resultDiv.innerHTML = `<div class="success">✓ Success</div><pre>${JSON.stringify(data.result || data, null, 2)}</pre>`;
        } else {
            resultDiv.innerHTML = `<div class="error">✗ ${data.error || data.message || 'Failed'}</div>`;
        }
    } catch (error) {
        resultDiv.innerHTML = `<div class="error">✗ Error: ${error.message}</div>`;
    }
}
