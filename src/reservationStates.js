// Values of the ReservaEstado table (see db/02-seed.sql).
module.exports = Object.freeze({
  POR_PAGAR: 1, // unpaid (not used by the app yet)
  ATIVA: 2, // active: today is the reservation day, a space is held
  CANCELADA: 3, // expired / not used
  UTILIZADA: 4, // used: code validated at the gate
  EM_ESPERA: 5, // pending: booked for a future day
});
