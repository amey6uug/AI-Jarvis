"""
WebSocket client for communicating with orchestrator
"""

import asyncio
import json
import time
import websocket
from threading import Thread


class WebSocketClient:
    def __init__(self, config, logger, command_executor):
        self.config = config
        self.logger = logger
        self.command_executor = command_executor
        self.ws = None
        self.connected = False
        self.running = False
        self.heartbeat_task = None
        
    async def connect(self):
        """Connect to the orchestrator"""
        url = self.config['orchestrator']['url']
        self.logger.info(f"Connecting to orchestrator: {url}")
        
        self.running = True
        
        # Run WebSocket in a thread (since websocket-client is sync)
        self.ws_thread = Thread(target=self._run_websocket, daemon=True)
        self.ws_thread.start()
        
        # Wait for connection
        for _ in range(10):
            if self.connected:
                break
            await asyncio.sleep(0.5)
        
        if self.connected:
            self.logger.info("Connected to orchestrator")
            # Start heartbeat
            self.heartbeat_task = asyncio.create_task(self._heartbeat_loop())
        else:
            self.logger.error("Failed to connect to orchestrator")
    
    async def disconnect(self):
        """Disconnect from orchestrator"""
        self.running = False
        
        if self.heartbeat_task:
            self.heartbeat_task.cancel()
        
        if self.ws:
            self.ws.close()
        
        self.connected = False
        self.logger.info("Disconnected from orchestrator")
    
    def _run_websocket(self):
        """Run WebSocket connection in thread"""
        while self.running:
            try:
                url = self.config['orchestrator']['url']
                self.ws = websocket.WebSocketApp(
                    url,
                    on_open=self._on_open,
                    on_message=self._on_message,
                    on_error=self._on_error,
                    on_close=self._on_close
                )
                self.ws.run_forever()
            except Exception as e:
                self.logger.error(f"WebSocket error: {e}")
            
            if self.running:
                self.logger.info(f"Reconnecting in {self.config['orchestrator']['reconnect_interval']}s...")
                time.sleep(self.config['orchestrator']['reconnect_interval'])
    
    def _on_open(self, ws):
        """Handle connection open"""
        self.logger.info("WebSocket connection opened")
        
        # Send authentication
        auth_msg = {
            'type': 'auth',
            'token': self.config['device']['token']
        }
        ws.send(json.dumps(auth_msg))
    
    def _on_message(self, ws, message):
        """Handle incoming messages"""
        try:
            data = json.loads(message)
            msg_type = data.get('type')
            
            if msg_type == 'auth_success':
                self.connected = True
                self.logger.info("Authentication successful")
                self.logger.info(f"Capabilities: {data.get('capabilities', [])}")
            
            elif msg_type == 'auth_failed':
                self.logger.error(f"Authentication failed: {data.get('reason')}")
                self.connected = False
                self.running = False
            
            elif msg_type == 'heartbeat_ack':
                self.logger.debug("Heartbeat acknowledged")
            
            elif msg_type == 'command':
                self._handle_command(data)
            
            elif msg_type == 'error':
                self.logger.error(f"Server error: {data.get('message')}")
        
        except json.JSONDecodeError as e:
            self.logger.error(f"Invalid JSON message: {e}")
        except Exception as e:
            self.logger.error(f"Error processing message: {e}")
    
    def _on_error(self, ws, error):
        """Handle WebSocket errors"""
        self.logger.error(f"WebSocket error: {error}")
        self.connected = False
    
    def _on_close(self, ws, close_status_code, close_msg):
        """Handle connection close"""
        self.logger.info(f"WebSocket closed: {close_status_code} - {close_msg}")
        self.connected = False
    
    def _handle_command(self, data):
        """Handle command execution request"""
        command_id = data.get('id')
        command = data.get('command')
        args = data.get('args', {})
        
        self.logger.info(f"Received command: {command} (ID: {command_id})")
        
        # Execute command asynchronously
        Thread(target=self._execute_command, args=(command_id, command, args), daemon=True).start()
    
    def _execute_command(self, command_id, command, args):
        """Execute a command and send response"""
        try:
            result = self.command_executor.execute(command, args)
            
            response = {
                'type': 'command_response',
                'id': command_id,
                'deviceId': self.config['device']['id'],
                'result': result,
                'timestamp': int(time.time() * 1000)
            }
            
            if self.ws:
                self.ws.send(json.dumps(response))
                self.logger.info(f"Command {command_id} completed successfully")
        
        except Exception as e:
            self.logger.error(f"Command execution error: {e}", exc_info=True)
            
            error_response = {
                'type': 'command_response',
                'id': command_id,
                'deviceId': self.config['device']['id'],
                'error': str(e),
                'timestamp': int(time.time() * 1000)
            }
            
            if self.ws:
                self.ws.send(json.dumps(error_response))
    
    async def _heartbeat_loop(self):
        """Send periodic heartbeats"""
        interval = self.config['orchestrator']['heartbeat_interval']
        
        while self.running and self.connected:
            try:
                heartbeat = {
                    'type': 'heartbeat',
                    'deviceId': self.config['device']['id'],
                    'ts': int(time.time()),
                    'capabilities': self.config['device'].get('capabilities', [])
                }
                
                if self.ws:
                    self.ws.send(json.dumps(heartbeat))
                    self.logger.debug("Heartbeat sent")
                
                await asyncio.sleep(interval)
            
            except asyncio.CancelledError:
                break
            except Exception as e:
                self.logger.error(f"Heartbeat error: {e}")
                await asyncio.sleep(interval)
