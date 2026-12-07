require('dotenv').config();

const isProduction = process.env.NODE_ENV === 'production';
const isTest = process.env.NODE_ENV === 'test';

function required(name, fallbackForDev) {
  const value = process.env[name];
  if (value) return value;
  if (!isProduction && fallbackForDev !== undefined) return fallbackForDev;
  throw new Error(`Missing required environment variable: ${name}`);
}

module.exports = {
  isProduction,
  isTest,
  port: Number(process.env.PORT) || 4000,
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'easyparking',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'easyparking',
  },
  // A random secret must be set in production; a fixed one is only allowed locally.
  sessionSecret: required('SESSION_SECRET', 'dev-only-insecure-secret'),
  // Shared secret for the parking-gate device that validates reservation codes.
  // If unset, the gate endpoint is disabled.
  gateApiKey: process.env.GATE_API_KEY || null,
  // Browser-side GraphHopper key (restrict it by HTTP referrer in the GraphHopper dashboard).
  graphhopperKey: process.env.GRAPHHOPPER_KEY || null,
};
