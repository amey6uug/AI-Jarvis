const { generateDeviceToken, generateToken } = require('../middleware/auth');
const crypto = require('crypto');

// Generate a device token
function generateDeviceTokenCLI() {
  const deviceId = process.argv[2] || `device-${crypto.randomBytes(4).toString('hex')}`;
  const capabilities = process.argv[3] 
    ? process.argv[3].split(',') 
    : ['web_access', 'app_launch', 'screen_capture', 'notifications', 'system_info'];

  const token = generateDeviceToken(deviceId, capabilities);

  console.log('\n=== Device Token Generated ===');
  console.log('Device ID:', deviceId);
  console.log('Capabilities:', capabilities.join(', '));
  console.log('\nToken:');
  console.log(token);
  console.log('\nSave this token in your agent\'s config.yaml file.');
  console.log('\nUsage: node generate-token.js [deviceId] [capability1,capability2,...]');
  console.log('Example: node generate-token.js my-laptop web_access,app_launch\n');
}

// Generate a user token
function generateUserTokenCLI() {
  const userId = process.argv[2] || `user-${crypto.randomBytes(4).toString('hex')}`;
  const capabilities = process.argv[3]
    ? process.argv[3].split(',')
    : ['all'];

  const token = generateToken(userId, capabilities);

  console.log('\n=== User Token Generated ===');
  console.log('User ID:', userId);
  console.log('Capabilities:', capabilities.join(', '));
  console.log('\nToken:');
  console.log(token);
  console.log('\nUse this token in API requests with Authorization: Bearer <token>\n');
}

// Check command line arg
const mode = process.env.MODE || 'device';
if (mode === 'user') {
  generateUserTokenCLI();
} else {
  generateDeviceTokenCLI();
}
