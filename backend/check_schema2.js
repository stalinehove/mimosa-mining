const pool = require('./db')
setTimeout(async () => {
  const cols = await pool.query(`
    SELECT column_name, data_type, column_default, is_nullable
    FROM information_schema.columns
    WHERE table_name IN ('section','pillar') AND table_schema='public'
    ORDER BY table_name, ordinal_position
  `)
  console.log('COLUMNS:')
  cols.rows.forEach(r => console.log(` ${r.table_name}.${r.column_name} | ${r.data_type} | nullable:${r.is_nullable}`))

  // Y range of pillars
  const yr = await pool.query('SELECT MIN(northing), MAX(northing), AVG(northing) FROM pillar')
  console.log('\nNorthing range:', yr.rows[0])
  process.exit()
}, 1000)
