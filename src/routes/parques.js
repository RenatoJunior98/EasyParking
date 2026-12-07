const express = require('express');
const db = require('../db');
const { HttpError } = require('../middleware/errors');
const { requireLogin } = require('../middleware/auth');
const v = require('../validation');

const router = express.Router();

const PARK_COLUMNS = `ParqueID, Nome, Descricao, Latitude, Longitude, Tipologia,
  LugaresTotal, LugaresDisponiveis, LugaresPrioritarios, PrecoDiario`;

router.get('/', async (req, res) => {
  const nome = typeof req.query.nome === 'string' ? req.query.nome.trim().slice(0, 45) : '';
  const parks = await db.query(
    `SELECT ${PARK_COLUMNS} FROM Parque INNER JOIN Preco ON Preco_ID = PrecoID
     WHERE (? = '' OR Nome LIKE CONCAT('%', ?, '%'))
     ORDER BY Nome ASC`,
    [nome, nome]
  );
  res.json(parks);
});

router.get('/:id', async (req, res) => {
  const id = v.positiveInt(req.params.id, 'id');
  const rows = await db.query(
    `SELECT ${PARK_COLUMNS} FROM Parque INNER JOIN Preco ON Preco_ID = PrecoID WHERE ParqueID = ?`,
    [id]
  );
  if (rows.length === 0) throw new HttpError(404, 'Car park not found');
  res.json(rows[0]);
});

router.get('/:id/reviews', async (req, res) => {
  const id = v.positiveInt(req.params.id, 'id');
  const reviews = await db.query(
    `SELECT u.Nome, r.Classificacao, r.Comentario
     FROM Review r INNER JOIN \`User\` u ON u.UserID = r.User_ID
     WHERE r.Parque_ID = ? ORDER BY r.ReviewID DESC`,
    [id]
  );
  const media = reviews.length
    ? (reviews.reduce((sum, r) => sum + r.Classificacao, 0) / reviews.length).toFixed(1)
    : null;
  res.json({ reviews, classificacaoMedia: media });
});

/**
 * Simulated entry/exit sensor: a car enters (-1) or leaves (+1).
 * Single atomic UPDATE so concurrent calls can never push the count outside 0..LugaresTotal.
 */
router.put('/:id/lugares', requireLogin, async (req, res) => {
  const id = v.positiveInt(req.params.id, 'id');
  const delta = Number(req.body?.delta);
  if (delta !== 1 && delta !== -1) throw new HttpError(400, 'delta must be 1 or -1');

  const result = await db.query(
    `UPDATE Parque SET LugaresDisponiveis = LugaresDisponiveis + ?
     WHERE ParqueID = ? AND LugaresDisponiveis + ? BETWEEN 0 AND LugaresTotal`,
    [delta, id, delta]
  );
  if (result.affectedRows === 0) throw new HttpError(409, 'Car park is full/empty or does not exist');
  res.status(204).end();
});

module.exports = router;
