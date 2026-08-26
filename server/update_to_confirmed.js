const { query } = require('./db');
query("UPDATE bookings SET status = 'confirmed' WHERE status = 'booked'")
  .then(res => { console.log('Updated ' + res.rowCount + ' rows'); process.exit(0); })
  .catch(console.error);
