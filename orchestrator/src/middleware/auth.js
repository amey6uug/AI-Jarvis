const jwt = require('jsonwebtoken');
const config = require('../config/loader');
const logger = require('../utils/logger');

// In-memory token store (use Redis in production)
const validTokens = new Map();

// Middleware to verify JWT tokens
function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.substring(7);
    
    // Verify token
    const decoded = jwt.verify(token, config.security.jwtSecret);
    
    // Check if token is in valid tokens store
    if (!validTokens.has(token)) {
      return res.status(401).json({ error: 'Token revoked or invalid' });
    }

    // Attach user info to request
    req.user = decoded;
    next();
  } catch (error) {
    logger.error('Auth error:', error);
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token' });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    return res.status(500).json({ error: 'Authentication failed' });
  }
}

// Generate a new token
function generateToken(userId, capabilities = []) {
  const payload = {
    id: userId,
    capabilities,
    type: 'user',
    iat: Math.floor(Date.now() / 1000)
  };
  
  const token = jwt.sign(payload, config.security.jwtSecret, {
    expiresIn: config.security.tokenExpiry
  });
  
  validTokens.set(token, { userId, capabilities, createdAt: Date.now() });
  
  return token;
}

// Generate a device token
function generateDeviceToken(deviceId, capabilities = []) {
  const payload = {
    id: deviceId,
    capabilities,
    type: 'device',
    iat: Math.floor(Date.now() / 1000)
  };
  
  const token = jwt.sign(payload, config.security.jwtSecret, {
    expiresIn: config.security.refreshTokenExpiry
  });
  
  return token;
}

// Revoke token
function revokeToken(token) {
  validTokens.delete(token);
}

// Verify device token
function verifyDeviceToken(token) {
  try {
    const decoded = jwt.verify(token, config.security.jwtSecret);
    if (decoded.type !== 'device') {
      return { valid: false, reason: 'Not a device token' };
    }
    return { valid: true, deviceId: decoded.id, capabilities: decoded.capabilities };
  } catch (error) {
    return { valid: false, reason: error.message };
  }
}

module.exports = {
  authMiddleware,
  generateToken,
  generateDeviceToken,
  revokeToken,
  verifyDeviceToken
};
