#!/usr/bin/env node
/**
 * Audit Chain Verification Tool
 * Verifies HMAC integrity of Jarvis audit log
 * 
 * Usage: node audit-verify.js <audit-log-path> [hmac-secret]
 */

import { readFileSync } from 'fs';
import { createHmac } from 'crypto';

const args = process.argv.slice(2);

if (args.length < 1) {
  console.error('Usage: node audit-verify.js <audit-log-path> [hmac-secret]');
  console.error('Example: node audit-verify.js ../orchestrator-v2/logs/audit.log');
  process.exit(1);
}

const logPath = args[0];
const hmacSecret = args[1] || process.env.AUDIT_HMAC_SECRET || 'change-me-in-production';

console.log('🔍 Jarvis Audit Log Verification\n');
console.log(`📄 Log file: ${logPath}`);
console.log(`🔐 HMAC secret: ${hmacSecret ? '***' + hmacSecret.slice(-4) : 'not provided'}\n`);

try {
  // Read log file
  const content = readFileSync(logPath, 'utf-8');
  const lines = content.trim().split('\n').filter(l => l.length > 0);

  if (lines.length === 0) {
    console.log('ℹ️  Log file is empty (no entries to verify)');
    process.exit(0);
  }

  console.log(`📊 Total entries: ${lines.length}\n`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  let prevHash = 'GENESIS';
  let valid = true;
  let invalidIndex = -1;

  for (let i = 0; i < lines.length; i++) {
    const entry = JSON.parse(lines[i]);

    // Verify prevHash chain
    if (entry.prevHash !== prevHash) {
      console.error(`❌ CHAIN BREAK at entry ${i}:`);
      console.error(`   Expected prevHash: ${prevHash}`);
      console.error(`   Actual prevHash:   ${entry.prevHash}`);
      valid = false;
      invalidIndex = i;
      break;
    }

    // Verify HMAC
    const entryWithoutHmac = {
      timestamp: entry.timestamp,
      deviceId: entry.deviceId,
      userId: entry.userId,
      action: entry.action,
      command: entry.command,
      args: entry.args,
      result: entry.result,
      error: entry.error,
      prevHash: entry.prevHash,
    };

    const payload = JSON.stringify(entryWithoutHmac);
    const expectedHmac = createHmac('sha256', hmacSecret).update(payload).digest('hex');

    if (expectedHmac !== entry.hmac) {
      console.error(`❌ HMAC MISMATCH at entry ${i}:`);
      console.error(`   Expected: ${expectedHmac}`);
      console.error(`   Actual:   ${entry.hmac}`);
      console.error(`   Entry: ${JSON.stringify(entry, null, 2)}`);
      valid = false;
      invalidIndex = i;
      break;
    }

    // Progress indicator
    if ((i + 1) % 100 === 0) {
      console.log(`✓ Verified ${i + 1} entries...`);
    }

    prevHash = entry.hmac;
  }

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  if (valid) {
    console.log('✅ AUDIT CHAIN VALID');
    console.log(`\n   All ${lines.length} entries verified successfully`);
    console.log('   HMAC chain is intact');
    console.log('   No tampering detected\n');

    // Summary statistics
    const actions = {};
    const devices = new Set();
    
    for (const line of lines) {
      const entry = JSON.parse(line);
      actions[entry.action] = (actions[entry.action] || 0) + 1;
      devices.add(entry.deviceId);
    }

    console.log('📊 Summary:');
    console.log(`   Unique devices: ${devices.size}`);
    console.log(`   Action breakdown:`);
    for (const [action, count] of Object.entries(actions).sort((a, b) => b[1] - a[1])) {
      console.log(`     - ${action}: ${count}`);
    }
    console.log('');

    process.exit(0);
  } else {
    console.log('❌ AUDIT CHAIN INVALID');
    console.log(`\n   Chain broken at entry ${invalidIndex}`);
    console.log('   ⚠️  POSSIBLE TAMPERING DETECTED\n');
    process.exit(1);
  }

} catch (error) {
  console.error('\n❌ Verification failed:', error.message);
  process.exit(1);
}
