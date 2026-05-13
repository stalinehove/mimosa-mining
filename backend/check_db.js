const pool = require('./db')
setTimeout(async () => {
  try {
    const t = await pool.query("SELECT tablename FROM pg_tables WHERE schemaname='public'")
    console.log('TABLES:', t.rows.map(r => r.tablename))
    const v = await pool.query("SELECT viewname FROM pg_views WHERE schemaname='public'")
    console.log('VIEWS:', v.rows.map(r => r.viewname))
    try {
      const c = await pool.query('SELECT COUNT(*) FROM pillar')
      console.log('pillar row count:', c.rows[0].count)
    } catch(e) { console.log('pillar table error:', e.message) }
    try {
      const c2 = await pool.query('SELECT COUNT(*) FROM v_pillar_full')
      console.log('v_pillar_full row count:', c2.rows[0].count)
    } catch(e) { console.log('v_pillar_full error:', e.message) }
  } catch(e) { console.error(e.message) }
  process.exit()
}, 1500)
