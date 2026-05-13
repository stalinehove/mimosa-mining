const pool = require('./db')
setTimeout(async () => {
  const r = await pool.query("SELECT pg_get_constraintdef(c.oid) AS def FROM pg_constraint c JOIN pg_class t ON c.conrelid=t.oid WHERE t.relname='section'")
  console.log('Section constraints:')
  r.rows.forEach(row => console.log(' ', row.def))
  process.exit()
}, 1000)
