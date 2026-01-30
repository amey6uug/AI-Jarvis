#!/usr/bin/env python3
"""
Jarvis Device Agent
Main entry point for the cross-platform device control agent
"""

import asyncio
import signal
import sys
import logging
from pathlib import Path

from config.loader import load_config
from services.websocket_client import WebSocketClient
from services.command_executor import CommandExecutor
from utils.logger import setup_logger


class JarvisAgent:
    def __init__(self):
        self.config = load_config()
        self.logger = setup_logger(self.config)
        self.running = False
        
        # Initialize services
        self.command_executor = CommandExecutor(self.config, self.logger)
        self.ws_client = WebSocketClient(
            self.config,
            self.logger,
            self.command_executor
        )
        
    async def start(self):
        """Start the agent"""
        self.logger.info("Starting Jarvis Agent...")
        self.logger.info(f"Device ID: {self.config['device']['id']}")
        self.logger.info(f"Orchestrator: {self.config['orchestrator']['url']}")
        
        self.running = True
        
        # Setup signal handlers
        signal.signal(signal.SIGINT, self._signal_handler)
        signal.signal(signal.SIGTERM, self._signal_handler)
        
        # Connect to orchestrator
        await self.ws_client.connect()
        
        # Keep running
        try:
            while self.running:
                await asyncio.sleep(1)
        except Exception as e:
            self.logger.error(f"Error in main loop: {e}")
        finally:
            await self.stop()
    
    async def stop(self):
        """Stop the agent gracefully"""
        if not self.running:
            return
            
        self.logger.info("Stopping Jarvis Agent...")
        self.running = False
        
        # Disconnect from orchestrator
        await self.ws_client.disconnect()
        
        self.logger.info("Agent stopped")
    
    def _signal_handler(self, signum, frame):
        """Handle shutdown signals"""
        self.logger.info(f"Received signal {signum}")
        self.running = False


def main():
    """Main entry point"""
    agent = JarvisAgent()
    
    try:
        # Run the agent
        asyncio.run(agent.start())
    except KeyboardInterrupt:
        print("\nShutting down...")
    except Exception as e:
        logging.error(f"Fatal error: {e}", exc_info=True)
        sys.exit(1)
    
    sys.exit(0)


if __name__ == "__main__":
    main()
