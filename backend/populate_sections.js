const pool = require('./db')
require('dotenv').config()

setTimeout(async () => {
  // Insert the two sections
  await pool.query(`
    INSERT INTO section (section_id, section_name, stratum)
    VALUES (1, 'North 5', 'North Bottom'), (2, 'South 5', 'South Bottom')
    ON CONFLICT (section_id) DO UPDATE SET section_name = EXCLUDED.section_name
  `)
  console.log('Sections inserted ✓')

  // Use average northing as the dividing line
  const { rows } = await pool.query('SELECT AVG(northing)::numeric(12,3) AS mid FROM pillar')
  const mid = parseFloat(rows[0].mid)
  console.log('Northing midpoint:', mid)

  const { rowCount: n } = await pool.query('UPDATE pillar SET section_id = 1 WHERE northing > $1', [mid])
  const { rowCount: s } = await pool.query('UPDATE pillar SET section_id = 2 WHERE northing <= $1', [mid])
  console.log(`Assigned: North 5 = ${n} pillars, South 5 = ${s} pillars`)

  // Verify via view
  const v = await pool.query(`
    SELECT section_name, COUNT(*) AS cnt FROM v_pillar_full
    GROUP BY section_name ORDER BY section_name
  `)
  console.table(v.rows)
  process.exit()
}, 1000)
