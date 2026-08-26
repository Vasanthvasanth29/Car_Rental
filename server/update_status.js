const { query } = require('./db'); 
query("UPDATE bookings SET status = 'booked' WHERE status IN ('pending', 'confirmed')")
  .then(res => { console.log('Updated ' + res.rowCount + ' rows'); process.exit(0); })
  .catch(err => { console.error(err); process.exit(1); });
