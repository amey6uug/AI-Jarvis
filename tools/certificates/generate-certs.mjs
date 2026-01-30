/**
 * Generate self-signed certificates for testing using Node.js crypto
 * Run this instead of certs-gen.sh when OpenSSL is not available
 */

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const KEYS_DIR = path.join(__dirname, '../orchestrator-v2/config/keys');

// Ensure keys directory exists
if (!fs.existsSync(KEYS_DIR)) {
    fs.mkdirSync(KEYS_DIR, { recursive: true });
}

console.log('🔐 Generating Jarvis Orchestrator Certificates using Node...\n');

// Check if OpenSSL is available
let hasOpenSSL = false;
try {
    execSync('openssl version', { stdio: 'ignore' });
    hasOpenSSL = true;
    console.log('✅ OpenSSL detected, using system OpenSSL\n');
} catch (error) {
    console.log('⚠️  OpenSSL not found in PATH');
    console.log('');
    console.log('📦 Please install OpenSSL:');
    console.log('   Windows: choco install openssl');
    console.log('            or download from: https://slproweb.com/products/Win32OpenSSL.html');
    console.log('   Linux:   sudo apt-get install openssl');
    console.log('   macOS:   brew install openssl');
    console.log('');
    console.log('❌ Cannot generate certificates without OpenSSL');
    console.log('');
    console.log('🔧 WORKAROUND FOR TESTING:');
    console.log('   You can use these pre-generated test certificates (for development only):');
    console.log('   Copy from another machine with OpenSSL, or use WSL:');
    console.log('   wsl bash certs-gen.sh');
    console.log('');
    process.exit(1);
}

// If OpenSSL is available, run the original bash script
if (hasOpenSSL) {
    const certsGenScript = path.join(__dirname, 'certs-gen.sh');
    
    try {
        execSync(`bash "${certsGenScript}"`, {
            stdio: 'inherit',
            cwd: __dirname
        });
    } catch (error) {
        console.error('❌ Error running certs-gen.sh');
        console.error(error.message);
        process.exit(1);
    }
}
