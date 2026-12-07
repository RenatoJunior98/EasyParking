const crypto = require('crypto');
const config = require('../config');
const { HttpError } = require('./errors');

/** Rejects the request unless a user is logged in (identity comes from the session, never the client). */
function requireLogin(req, res, next) {
  if (!req.session || !req.session.user) {
    return next(new HttpError(401, 'Login required'));
  }
  next();
}

/** Service-to-service auth for the parking-gate device: constant-time API key check. */
function requireGateKey(req, res, next) {
  if (!config.gateApiKey) {
    return next(new HttpError(503, 'Gate endpoint is not configured'));
  }
  const provided = Buffer.from(String(req.get('x-gate-key') || ''));
  const expected = Buffer.from(config.gateApiKey);
  if (provided.length !== expected.length || !crypto.timingSafeEqual(provided, expected)) {
    return next(new HttpError(401, 'Invalid gate key'));
  }
  next();
}

module.exports = { requireLogin, requireGateKey };
