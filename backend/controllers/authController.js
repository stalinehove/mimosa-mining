const pool = require('../db')
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')

const register = async (req, res) => {
  const { username, full_name, email, password, role } = req.body

  if (!username || !full_name || !email || !password || !role) {
    return res.status(400).json({ message: 'All fields are required' })
  }

  try {
    const existing = await pool.query(
      'SELECT user_id FROM app_user WHERE email = $1 OR username = $2',
      [email, username]
    )
    if (existing.rows.length > 0) {
      return res.status(400).json({ message: 'Email or username already registered' })
    }

    const password_hash = await bcrypt.hash(password, 10)
    await pool.query(
      `INSERT INTO app_user (username, password_hash, full_name, email, role)
       VALUES ($1, $2, $3, $4, $5)`,
      [username, password_hash, full_name, email, role]
    )
    res.status(201).json({ message: 'Account created successfully' })
  } catch (err) {
    console.error('REGISTER ERROR:', err.message)
    res.status(500).json({ message: 'Server error' })
  }
}

const login = async (req, res) => {
  const { email, password, role } = req.body

  if (!email || !password || !role) {
    return res.status(400).json({ message: 'All fields are required' })
  }

  try {
    const result = await pool.query(
      'SELECT * FROM app_user WHERE email = $1',
      [email]
    )
    if (result.rows.length === 0) {
      return res.status(400).json({ message: 'Invalid email or password' })
    }

    const user = result.rows[0]

    if (!user.is_active) {
      return res.status(403).json({ message: 'Account is inactive. Contact your administrator.' })
    }

    if (user.role !== role) {
      return res.status(400).json({ message: `This account is not registered as a ${role}` })
    }

    const valid = await bcrypt.compare(password, user.password_hash)
    if (!valid) {
      return res.status(400).json({ message: 'Invalid email or password' })
    }

    await pool.query(
      'UPDATE app_user SET last_login = NOW() WHERE user_id = $1',
      [user.user_id]
    )

    const token = jwt.sign(
      { id: user.user_id, role: user.role, fullname: user.full_name },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    )

    res.json({
      token,
      user: {
        id: user.user_id,
        fullname: user.full_name,
        email: user.email,
        role: user.role
      }
    })
  } catch (err) {
    console.error('LOGIN ERROR:', err.message)
    res.status(500).json({ message: 'Server error' })
  }
}

module.exports = { register, login }
