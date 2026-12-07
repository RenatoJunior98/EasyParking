const express = require('express');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const db = require('../db');
const config = require('../config');
const { HttpError } = require('../middleware/errors');
const { requireLogin } = require('../middleware/auth');
const v = require('../validation');

const router = express.Router();
const BCRYPT_ROUNDS = 12;
// Compared against when the username does not exist, so a failed login takes the same
// time either way and does not reveal which usernames are registered.
const DUMMY_HASH = bcrypt.hashSync('timing-equaliser', BCRYPT_ROUNDS);

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.isTest ? 1000 : 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many login attempts, try again later' },
});

router.post('/register', loginLimiter, async (req, res) => {
  const nome = v.string(req.body?.nome, 'nome', { max: 45 });
  const username = v.string(req.body?.username, 'username', { min: 3, max: 45 });
  const password = v.string(req.body?.password, 'password', { min: 8, max: 72 });

  const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  try {
    await db.query('INSERT INTO `User` (Username, PasswordHash, Nome) VALUES (?, ?, ?)', [username, hash, nome]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'Username is already taken');
    throw err;
  }
  res.status(201).json({ message: 'Account created' });
});

router.post('/login', loginLimiter, async (req, res) => {
  const username = v.string(req.body?.username, 'username', { max: 45 });
  const password = v.string(req.body?.password, 'password', { max: 72 });

  const rows = await db.query('SELECT UserID, Nome, PasswordHash FROM `User` WHERE Username = ?', [username]);
  const user = rows[0];
  const ok = await bcrypt.compare(password, user ? user.PasswordHash : DUMMY_HASH);
  if (!user || !ok) throw new HttpError(401, 'Invalid username or password');

  // New session ID on login prevents session fixation.
  await new Promise((resolve, reject) => req.session.regenerate((err) => (err ? reject(err) : resolve())));
  req.session.user = { id: user.UserID, nome: user.Nome };
  res.json({ nome: user.Nome });
});

router.post('/logout', (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('ep.sid');
    res.status(204).end();
  });
});

router.get('/me', requireLogin, (req, res) => {
  res.json({ nome: req.session.user.nome });
});

module.exports = router;
