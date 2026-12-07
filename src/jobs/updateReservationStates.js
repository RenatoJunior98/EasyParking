const db = require('../db');
const STATE = require('../reservationStates');

/**
 * Daily reservation lifecycle (was a PUT endpoint any browser could trigger; now a server job).
 * Idempotent, so it is safe to run on start-up and then every hour.
 *  1. Active reservations from past days were never used: release their space, mark expired.
 *  2. Pending reservations from past days (server was down that day): mark expired.
 *  3. Pending reservations for today become active and hold one space each.
 */
async function updateReservationStates() {
  return db.transaction(async (conn) => {
    const [noShows] = await conn.execute(
      `SELECT Parque_ID, COUNT(*) AS n FROM Reserva
       WHERE DiaReserva < CURDATE() AND RE_ID = ? GROUP BY Parque_ID FOR UPDATE`,
      [STATE.ATIVA]
    );
    for (const { Parque_ID, n } of noShows) {
      await conn.execute(
        'UPDATE Parque SET LugaresDisponiveis = LEAST(LugaresDisponiveis + ?, LugaresTotal) WHERE ParqueID = ?',
        [n, Parque_ID]
      );
    }
    await conn.execute('UPDATE Reserva SET RE_ID = ? WHERE DiaReserva < CURDATE() AND RE_ID IN (?, ?)', [
      STATE.CANCELADA,
      STATE.ATIVA,
      STATE.EM_ESPERA,
    ]);

    const [startingToday] = await conn.execute(
      `SELECT Parque_ID, COUNT(*) AS n FROM Reserva
       WHERE DiaReserva = CURDATE() AND RE_ID = ? GROUP BY Parque_ID FOR UPDATE`,
      [STATE.EM_ESPERA]
    );
    for (const { Parque_ID, n } of startingToday) {
      await conn.execute(
        'UPDATE Parque SET LugaresDisponiveis = GREATEST(LugaresDisponiveis - ?, 0) WHERE ParqueID = ?',
        [n, Parque_ID]
      );
    }
    await conn.execute('UPDATE Reserva SET RE_ID = ? WHERE DiaReserva = CURDATE() AND RE_ID = ?', [
      STATE.ATIVA,
      STATE.EM_ESPERA,
    ]);

    return { expiredNoShows: noShows.length, activatedParks: startingToday.length };
  });
}

module.exports = { updateReservationStates };
