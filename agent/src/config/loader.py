"""
Configuration loader for Jarvis Agent
"""

import yaml
import os
from pathlib import Path


def load_config():
    """Load configuration from config.yaml"""
    config_path = Path(__file__).parent.parent / 'config.yaml'
    example_path = Path(__file__).parent.parent / 'config.example.yaml'
    
    if not config_path.exists():
        if example_path.exists():
            print(f"Warning: config.yaml not found, using example config")
            config_path = example_path
        else:
            raise FileNotFoundError("No configuration file found. Copy config.example.yaml to config.yaml")
    
    with open(config_path, 'r') as f:
        config = yaml.safe_load(f)
    
    # Override with environment variables
    if os.getenv('JARVIS_ORCHESTRATOR_URL'):
        config['orchestrator']['url'] = os.getenv('JARVIS_ORCHESTRATOR_URL')
    
    if os.getenv('JARVIS_DEVICE_TOKEN'):
        config['device']['token'] = os.getenv('JARVIS_DEVICE_TOKEN')
    
    if os.getenv('JARVIS_DEVICE_ID'):
        config['device']['id'] = os.getenv('JARVIS_DEVICE_ID')
    
    return config


def get_device_id(config):
    """Get the device ID"""
    return config['device']['id']


def get_capabilities(config):
    """Get device capabilities"""
    return config['device'].get('capabilities', [])


def get_token(config):
    """Get authentication token"""
    return config['device']['token']
