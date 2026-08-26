const { query } = require('./db');
query("SELECT column_name FROM information_schema.columns WHERE table_name = 'customers'")
  .then(res => { console.log(res.rows.map(r => r.column_name)); process.exit(0); })
  .catch(console.error);
