const express = require('express');
const db = require('../db');
const { HttpError } = require('../middleware/errors');
const { requireLogin } = require('../middleware/auth');
const { generateReservationCode } = require('../codes');
const STATE = require('../reservationStates');
const v = require('../validation');

const router = express.Router();
const MAX_DAYS_AHEAD = 90;

// Every route here works on the logged-in user's own data only: the user ID always
// comes from the server-side session, never from the URL or the request body.
router.use(requireLogin);

router.get('/', async (req, res) => {
  const rows = await db.query(
    `SELECT r.ReservaID, e.Estado, p.Nome, p.Descricao, r.Codigo,
            DATE_FORMAT(r.DataHora, '%d/%m/%Y %H:%i') AS DataHora,
            DATE_FORMAT(r.DiaReserva, '%d/%m/%Y') AS DiaReserva
     FROM Reserva r
     INNER JOIN ReservaEstado e ON e.REID = r.RE_ID
     INNER JOIN Parque p ON p.ParqueID = r.Parque_ID
     WHERE r.User_ID = ?
     ORDER BY r.DiaReserva DESC`,
    [req.session.user.id]
  );
  res.json(rows);
});

router.get('/notificacoes', async (req, res) => {
  const rows = await db.query(
    `SELECT r.ReservaID, e.Estado, r.Codigo, p.Nome, DATE_FORMAT(r.DiaReserva, '%d/%m/%Y') AS DiaReserva
     FROM Reserva r
     INNER JOIN ReservaEstado e ON e.REID = r.RE_ID
     INNER JOIN Parque p ON p.ParqueID = r.Parque_ID
     WHERE r.User_ID = ? AND r.RE_ID IN (?, ?) AND r.IsNotificado = 0
     ORDER BY FIELD(r.RE_ID, ?, ?), r.DiaReserva`,
    [req.session.user.id, STATE.ATIVA, STATE.EM_ESPERA, STATE.ATIVA, STATE.EM_ESPERA]
  );
  res.json({ reservas: rows, reservasCount: rows.length });
});

router.post('/', async (req, res) => {
  const parqueID = v.positiveInt(req.body?.parqueID, 'parqueID');
  const diaReserva = v.isoDate(req.body?.diaReserva, 'diaReserva');

  const [check] = await db.query(
    `SELECT
       EXISTS(SELECT 1 FROM Parque WHERE ParqueID = ?) AS parkExists,
       ? > CURDATE() AS isFuture,
       ? <= DATE_ADD(CURDATE(), INTERVAL ? DAY) AS withinWindow`,
    [parqueID, diaReserva, diaReserva, MAX_DAYS_AHEAD]
  );
  if (!check.parkExists) throw new HttpError(404, 'Car park not found');
  if (!check.isFuture) throw new HttpError(400, 'Reservations must be for tomorrow or later');
  if (!check.withinWindow) throw new HttpError(400, `Reservations can be made at most ${MAX_DAYS_AHEAD} days ahead`);

  // Codigo has a UNIQUE index: on the (very unlikely) collision, retry with a new code.
  for (let attempt = 0; attempt < 5; attempt++) {
    const codigo = generateReservationCode();
    try {
      const result = await db.query(
        `INSERT INTO Reserva (Codigo, User_ID, Parque_ID, DiaReserva, DataHora, RE_ID)
         VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, ?)`,
        [codigo, req.session.user.id, parqueID, diaReserva, STATE.EM_ESPERA]
      );
      return res.status(201).json({ reservaID: result.insertId, codigo });
    } catch (err) {
      if (err.code !== 'ER_DUP_ENTRY') throw err;
    }
  }
  throw new HttpError(503, 'Could not generate a reservation code, please try again');
});

router.put('/:id/notificacao', async (req, res) => {
  const id = v.positiveInt(req.params.id, 'id');
  // The User_ID condition is the authorisation check: other users' reservations simply don't match.
  const result = await db.query('UPDATE Reserva SET IsNotificado = 1 WHERE ReservaID = ? AND User_ID = ?', [
    id,
    req.session.user.id,
  ]);
  if (result.affectedRows === 0) throw new HttpError(404, 'Reservation not found');
  res.status(204).end();
});

module.exports = router;
