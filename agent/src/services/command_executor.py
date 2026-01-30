"""
Command executor - executes commands on the device
"""

import os
import platform
import subprocess
import webbrowser
import psutil
import pyautogui
from pathlib import Path
from io import BytesIO
import base64


class CommandExecutor:
    def __init__(self, config, logger):
        self.config = config
        self.logger = logger
        self.platform = platform.system()
        
        # Import platform-specific modules
        if self.platform == 'Windows':
            try:
                import win32gui
                import win32con
                self.win32gui = win32gui
                self.win32con = win32con
            except ImportError:
                self.logger.warning("pywin32 not available, some features may be limited")
        
    def execute(self, command, args):
        """Execute a command with given arguments"""
        self.logger.info(f"Executing command: {command}")
        
        # Map commands to handlers
        handlers = {
            'open_url': self._open_url,
            'run_app': self._run_app,
            'screenshot': self._screenshot,
            'type_text': self._type_text,
            'system_notification': self._system_notification,
            'file_info': self._file_info,
            'get_system_info': self._get_system_info,
        }
        
        handler = handlers.get(command)
        if not handler:
            raise ValueError(f"Unknown command: {command}")
        
        # Validate security before execution
        self._validate_security(command, args)
        
        # Execute command
        return handler(args)
    
    def _validate_security(self, command, args):
        """Validate command against security policies"""
        security = self.config.get('security', {})
        
        # Check if confirmation is required
        if command in security.get('require_confirmation', []):
            self.logger.warning(f"Command {command} requires confirmation (implement confirmation flow)")
        
        # Validate app whitelist
        if command == 'run_app':
            app_name = args.get('app_name', '').lower()
            whitelist = [a.lower() for a in security.get('whitelist_apps', [])]
            
            if whitelist and not any(app_name.endswith(w) or w in app_name for w in whitelist):
                raise PermissionError(f"App '{app_name}' is not in whitelist")
        
        # Validate file paths
        if command == 'file_info':
            path = args.get('path', '')
            blocked = security.get('blocked_paths', [])
            
            for blocked_path in blocked:
                if path.startswith(blocked_path):
                    raise PermissionError(f"Access to '{path}' is blocked")
    
    def _open_url(self, args):
        """Open a URL in the default browser"""
        url = args.get('url')
        if not url:
            raise ValueError("URL is required")
        
        # Validate URL
        if not url.startswith(('http://', 'https://')):
            raise ValueError("URL must start with http:// or https://")
        
        webbrowser.open(url)
        return {'success': True, 'url': url}
    
    def _run_app(self, args):
        """Launch an application"""
        app_name = args.get('app_name')
        if not app_name:
            raise ValueError("app_name is required")
        
        try:
            if self.platform == 'Windows':
                # Try to run as command
                subprocess.Popen(app_name, shell=True)
            elif self.platform == 'Darwin':  # macOS
                subprocess.Popen(['open', '-a', app_name])
            else:  # Linux
                subprocess.Popen([app_name])
            
            return {'success': True, 'app': app_name}
        
        except Exception as e:
            raise RuntimeError(f"Failed to launch app: {e}")
    
    def _screenshot(self, args):
        """Take a screenshot"""
        region = args.get('region', 'full')
        
        try:
            if region == 'full':
                screenshot = pyautogui.screenshot()
            else:
                # For now, only support full screen
                screenshot = pyautogui.screenshot()
            
            # Convert to base64
            buffered = BytesIO()
            quality = self.config.get('performance', {}).get('screenshot_quality', 85)
            screenshot.save(buffered, format='JPEG', quality=quality)
            img_str = base64.b64encode(buffered.getvalue()).decode()
            
            # Check size limit
            max_size = self.config.get('security', {}).get('max_screenshot_size', 5242880)
            if len(img_str) > max_size:
                raise ValueError(f"Screenshot too large: {len(img_str)} bytes")
            
            return {
                'success': True,
                'image': img_str,
                'format': 'jpeg',
                'size': len(img_str)
            }
        
        except Exception as e:
            raise RuntimeError(f"Screenshot failed: {e}")
    
    def _type_text(self, args):
        """Simulate keyboard input"""
        text = args.get('text')
        delay_ms = args.get('delay_ms', 50)
        
        if not text:
            raise ValueError("text is required")
        
        try:
            pyautogui.write(text, interval=delay_ms / 1000.0)
            return {'success': True, 'length': len(text)}
        
        except Exception as e:
            raise RuntimeError(f"Type text failed: {e}")
    
    def _system_notification(self, args):
        """Show a system notification"""
        title = args.get('title')
        message = args.get('message')
        
        if not title or not message:
            raise ValueError("title and message are required")
        
        try:
            if self.platform == 'Windows':
                # Use Windows notification
                from plyer import notification
                notification.notify(
                    title=title,
                    message=message,
                    app_name='Jarvis'
                )
            elif self.platform == 'Darwin':
                # macOS notification
                os.system(f'osascript -e \'display notification "{message}" with title "{title}"\'')
            else:
                # Linux notification
                os.system(f'notify-send "{title}" "{message}"')
            
            return {'success': True}
        
        except ImportError:
            # Fallback: just log it
            self.logger.info(f"NOTIFICATION: {title} - {message}")
            return {'success': True, 'fallback': True}
        except Exception as e:
            raise RuntimeError(f"Notification failed: {e}")
    
    def _file_info(self, args):
        """Get file or directory information"""
        path = args.get('path')
        if not path:
            raise ValueError("path is required")
        
        path_obj = Path(path)
        
        if not path_obj.exists():
            raise FileNotFoundError(f"Path not found: {path}")
        
        stat = path_obj.stat()
        
        return {
            'success': True,
            'path': str(path_obj.absolute()),
            'exists': True,
            'is_file': path_obj.is_file(),
            'is_dir': path_obj.is_dir(),
            'size': stat.st_size,
            'modified': stat.st_mtime,
            'created': stat.st_ctime
        }
    
    def _get_system_info(self, args):
        """Get system information"""
        try:
            cpu_percent = psutil.cpu_percent(interval=1)
            memory = psutil.virtual_memory()
            disk = psutil.disk_usage('/')
            
            return {
                'success': True,
                'platform': self.platform,
                'cpu': {
                    'percent': cpu_percent,
                    'count': psutil.cpu_count()
                },
                'memory': {
                    'total': memory.total,
                    'available': memory.available,
                    'percent': memory.percent
                },
                'disk': {
                    'total': disk.total,
                    'used': disk.used,
                    'free': disk.free,
                    'percent': disk.percent
                }
            }
        
        except Exception as e:
            raise RuntimeError(f"Failed to get system info: {e}")
