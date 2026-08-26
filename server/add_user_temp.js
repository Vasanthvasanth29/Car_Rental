require('dotenv').config();
const { query } = require('./db');
const bcrypt = require('bcryptjs');

async function main() {
  try {
    // 1. Ensure tenant 4 exists
    await query(`
      INSERT INTO tenants (tenant_id, name, is_active)
      VALUES ('4', 'client4', true)
      ON CONFLICT (tenant_id) DO NOTHING
    `);
    console.log('Tenant 4 checked/created.');

    // 2. Hash password
    const hashedPassword = await bcrypt.hash('Sethuds@12', 10);

    // 3. Upsert user
    const userRes = await query(`
      INSERT INTO users (email, password, name, tenant_id, role)
      VALUES ('sreesethumadhavands@gmail.com', $1, 'Sethu Madhavan', '4', 'admin')
      ON CONFLICT (email) 
      DO UPDATE SET password = $1, tenant_id = '4'
      RETURNING id, email, tenant_id
    `, [hashedPassword]);

    console.log('SUCCESS_USER_ADDED:', userRes.rows[0]);
    process.exit(0);
  } catch (err) {
    console.error('Error inserting user:', err);
    process.exit(1);
  }
}

main();
