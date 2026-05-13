const pool = require('./db')
setTimeout(async () => {
  // View definition
  const v = await pool.query("SELECT definition FROM pg_views WHERE viewname='v_pillar_full'")
  console.log('VIEW DEF:\n', v.rows[0]?.definition)

  // Section table
  const s = await pool.query('SELECT * FROM section LIMIT 10')
  console.log('\nSECTIONS:', s.rows)

  // Sample pillar row columns
  const p = await pool.query('SELECT * FROM v_pillar_full LIMIT 1')
  console.log('\nPILLAR COLUMNS:', Object.keys(p.rows[0] || {}))

  process.exit()
}, 1000)
