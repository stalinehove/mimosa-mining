const bcrypt = require('bcrypt')
const pool = require('./db')

setTimeout(async () => {
  // Get one user's hash and test a known password
  const r = await pool.query("SELECT username, email, role, password_hash FROM app_user WHERE role IN ('miner','geologist') LIMIT 3")
  console.log('Users:')
  r.rows.forEach(u => console.log(` ${u.role} | ${u.email} | hash starts: ${u.password_hash?.substring(0,20)}`))

  // Test bcrypt works at all
  const hash = await bcrypt.hash('test123', 10)
  const ok = await bcrypt.compare('test123', hash)
  console.log('\nbcrypt self-test:', ok ? 'WORKING' : 'BROKEN')

  process.exit()
}, 1000)
