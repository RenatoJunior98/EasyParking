const express = require('express');
const db = require('../db');
const { HttpError } = require('../middleware/errors');
const { requireLogin } = require('../middleware/auth');
const v = require('../validation');

const router = express.Router();

router.post('/', requireLogin, async (req, res) => {
  const parqueID = v.positiveInt(req.body?.parqueID, 'parqueID');
  const classificacao = Number(req.body?.classificacao);
  if (!Number.isInteger(classificacao) || classificacao < 1 || classificacao > 5) {
    throw new HttpError(400, 'classificacao must be an integer from 1 to 5');
  }
  const comentario = req.body?.comentario ? v.string(req.body.comentario, 'comentario', { max: 255 }) : '';

  try {
    await db.query('INSERT INTO Review (Comentario, Classificacao, Parque_ID, User_ID) VALUES (?, ?, ?, ?)', [
      comentario,
      classificacao,
      parqueID,
      req.session.user.id,
    ]);
  } catch (err) {
    if (err.code === 'ER_NO_REFERENCED_ROW_2') throw new HttpError(404, 'Car park not found');
    throw err;
  }
  res.status(201).json({ message: 'Review added' });
});

module.exports = router;
