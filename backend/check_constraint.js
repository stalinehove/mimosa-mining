const { Pool } = require('pg')
require('dotenv').config()

const newPool = new Pool({ host: process.env.DB_HOST, port: process.env.DB_PORT, user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: 'staline_final_db' })
const oldPool = new Pool({ host: process.env.DB_HOST, port: process.env.DB_PORT, user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: 'Final_geospatial_db' })

setTimeout(async () => {
  const c = await newPool.query("SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conname='pillar_condition_class_check'")
  console.log('CONSTRAINT:', c.rows[0]?.def)

  const v = await oldPool.query('SELECT DISTINCT condition_label FROM geospatial_db."Survey_pillar_measurements" ORDER BY condition_label')
  console.log('OLD VALUES:', v.rows.map(r => r.condition_label))

  newPool.end()
  oldPool.end()
}, 1500)
