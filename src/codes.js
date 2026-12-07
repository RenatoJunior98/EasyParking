const crypto = require('crypto');

// No 0/O or 1/I so codes are easy to read out at a gate.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Cryptographically random reservation code (32^9 ≈ 3.5e13 possibilities). */
function generateReservationCode(length = 9) {
  let code = '';
  for (let i = 0; i < length; i++) {
    code += ALPHABET[crypto.randomInt(ALPHABET.length)];
  }
  return code;
}

module.exports = { generateReservationCode, ALPHABET };
