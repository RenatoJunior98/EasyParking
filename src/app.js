const path = require('path');
const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const morgan = require('morgan');
const config = require('./config');
const { notFound, errorHandler } = require('./middleware/errors');

function createApp({ sessionStore } = {}) {
  const app = express();

  if (config.isProduction) app.set('trust proxy', 1); // behind a TLS-terminating proxy

  // CSP is off for now because the pages still use inline event handlers and several CDNs;
  // the other helmet headers (nosniff, frameguard, HSTS, ...) are on.
  app.use(helmet({ contentSecurityPolicy: false }));
  if (!config.isTest) app.use(morgan('dev'));
  app.use(express.json({ limit: '10kb' }));

  app.use(
    session({
      name: 'ep.sid',
      secret: config.sessionSecret,
      store: sessionStore, // default MemoryStore is fine for a single-instance demo
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true, // not readable from JavaScript
        sameSite: 'lax', // not sent on cross-site POSTs (CSRF mitigation)
        secure: config.isProduction, // HTTPS only in production
        maxAge: 8 * 60 * 60 * 1000,
      },
    })
  );

  app.use(express.static(path.join(__dirname, '..', 'public')));

  app.use('/api/auth', require('./routes/auth'));
  app.use('/api/parques', require('./routes/parques'));
  app.use('/api/reservas', require('./routes/reservas'));
  app.use('/api/reviews', require('./routes/reviews'));
  app.use('/api/gate', require('./routes/gate'));
  app.get('/api/config', (req, res) => res.json({ graphhopperKey: config.graphhopperKey }));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
