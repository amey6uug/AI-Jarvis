const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');

class AuditLogger {
  constructor() {
    this.logsDir = path.join(__dirname, '../../logs');
    this.auditFile = path.join(this.logsDir, 'audit.json');
    this.ensureLogDirectory();
  }

  ensureLogDirectory() {
    if (!fs.existsSync(this.logsDir)) {
      fs.mkdirSync(this.logsDir, { recursive: true });
    }
  }

  async log(entry) {
    try {
      const logEntry = {
        ...entry,
        timestamp: entry.timestamp || Date.now(),
        date: new Date().toISOString()
      };

      // Append to audit log file
      fs.appendFileSync(
        this.auditFile,
        JSON.stringify(logEntry) + '\n',
        'utf8'
      );

      logger.info('Audit log entry created', { 
        user: entry.user, 
        command: entry.command 
      });
    } catch (error) {
      logger.error('Failed to write audit log:', error);
    }
  }

  async getLogs(options = {}) {
    try {
      if (!fs.existsSync(this.auditFile)) {
        return [];
      }

      const content = fs.readFileSync(this.auditFile, 'utf8');
      const lines = content.trim().split('\n').filter(line => line);
      let logs = lines.map(line => JSON.parse(line));

      // Apply filters
      if (options.userId) {
        logs = logs.filter(log => log.user === options.userId);
      }
      if (options.deviceId) {
        logs = logs.filter(log => log.deviceId === options.deviceId);
      }
      if (options.command) {
        logs = logs.filter(log => log.command === options.command);
      }
      if (options.startDate) {
        const start = new Date(options.startDate).getTime();
        logs = logs.filter(log => log.timestamp >= start);
      }
      if (options.endDate) {
        const end = new Date(options.endDate).getTime();
        logs = logs.filter(log => log.timestamp <= end);
      }

      // Sort by timestamp descending
      logs.sort((a, b) => b.timestamp - a.timestamp);

      // Limit results
      const limit = parseInt(options.limit) || 100;
      logs = logs.slice(0, limit);

      return logs;
    } catch (error) {
      logger.error('Failed to read audit logs:', error);
      throw error;
    }
  }

  async rotateLogs() {
    try {
      if (!fs.existsSync(this.auditFile)) {
        return;
      }

      const stats = fs.statSync(this.auditFile);
      const sizeMB = stats.size / (1024 * 1024);

      // Rotate if larger than 100MB
      if (sizeMB > 100) {
        const timestamp = new Date().toISOString().replace(/:/g, '-');
        const archivePath = path.join(
          this.logsDir,
          `audit-${timestamp}.json`
        );
        fs.renameSync(this.auditFile, archivePath);
        logger.info('Audit log rotated', { archivePath });
      }
    } catch (error) {
      logger.error('Failed to rotate audit logs:', error);
    }
  }
}

module.exports = AuditLogger;
