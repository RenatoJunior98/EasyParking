const express = require('express');
const db = require('../db');
const { HttpError } = require('../middleware/errors');
const { requireGateKey } = require('../middleware/auth');
const STATE = require('../reservationStates');
const v = require('../validation');

const router = express.Router();

/**
 * Called by the car-park gate when a driver enters a reservation code.
 * Authenticated with a shared API key (x-gate-key header), not a user session.
 * One conditional UPDATE both validates and consumes the code, so it can't be used twice.
 */
router.post('/checkin', requireGateKey, async (req, res) => {
  const codigo = v.string(req.body?.codigo, 'codigo', { max: 45 }).toUpperCase();
  const parqueID = v.positiveInt(req.body?.parqueID, 'parqueID');

  const result = await db.query(
    `UPDATE Reserva SET RE_ID = ?
     WHERE Codigo = ? AND Parque_ID = ? AND DiaReserva = CURDATE() AND RE_ID = ?`,
    [STATE.UTILIZADA, codigo, parqueID, STATE.ATIVA]
  );
  if (result.affectedRows === 0) {
    throw new HttpError(404, 'Invalid code, wrong car park, or reservation not active today');
  }
  res.json({ message: 'Code valid' });
});

module.exports = router;
