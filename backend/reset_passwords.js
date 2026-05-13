const bcrypt = require('bcrypt')
const pool = require('./db')

const resets = [
  { email: 'star@gmail.com',    password: 'miner123' },
  { email: 'staline@gmail.co',  password: 'miner123' },
  { email: 'staline@gmail.com', password: 'geo123'   },
  { email: 'elitah',            password: 'geo123'   },
]

setTimeout(async () => {
  for (const u of resets) {
    const hash = await bcrypt.hash(u.password, 10)
    const r = await pool.query(
      'UPDATE app_user SET password_hash = $1 WHERE email = $2 RETURNING username, email, role',
      [hash, u.email]
    )
    if (r.rows.length) {
      console.log(`✅ Reset: ${r.rows[0].role} | ${r.rows[0].email} → password: ${u.password}`)
    }
  }
  process.exit()
}, 1000)
