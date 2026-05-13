const pool = require('./db')
setTimeout(async () => {
  const r = await pool.query('SELECT user_id, username, email, role, is_active FROM app_user ORDER BY role')
  console.table(r.rows)
  process.exit()
}, 1000)
