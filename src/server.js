const config = require('./config');
const { createApp } = require('./app');
const { updateReservationStates } = require('./jobs/updateReservationStates');

const HOUR = 60 * 60 * 1000;

async function runJob() {
  try {
    const result = await updateReservationStates();
    console.log('Reservation states updated', result);
  } catch (err) {
    console.error('Reservation state job failed:', err.code || err.message);
  }
}

const app = createApp();
app.listen(config.port, () => {
  console.log(`EasyParking listening on http://localhost:${config.port}`);
  runJob();
  setInterval(runJob, HOUR).unref();
});
