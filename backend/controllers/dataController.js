const pool = require('../db')

// Columns each role is allowed to UPDATE in the pillar table.
// admin gets null = unrestricted.
const ROLE_COLUMNS = {
  surveyor:  ['easting', 'northing', 'elevation', 'pillar_width', 'pillar_length', 'pillar_height', 'bord_width', 'pillar_depth'],
  geologist: ['lithology', 'borehole_id', 'rock_mass_strength', 'specific_gravity', 'mass_density', 'pillar_strength', 'average_pillar_stress', 'cluster_label', 'condition_class'],
  miner:     ['ucs', 'fos', 'extraction_ratio'],
  admin:     null
}

// ===========================
// PILLARS
// ===========================
const getPillars = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM v_pillar_full ORDER BY pillar_id')
    res.json(result.rows)
  } catch (err) {
    console.error('GET PILLARS ERROR:', err.message)
    res.status(500).json({ message: err.message })
  }
}

const updatePillar = async (req, res) => {
  const { id } = req.params
  const role = req.user.role
  const allowed = ROLE_COLUMNS[role]
  const body = req.body

  // Strip fields the role cannot write
  const filtered = allowed
    ? Object.fromEntries(Object.entries(body).filter(([k]) => allowed.includes(k)))
    : { ...body }

  // Remove read-only / computed columns even for admin
  const readOnly = ['pillar_id', 'area', 'geom', 'created_at', 'updated_at', 'updated_by',
                    'section_name', 'stratum', 'borehole_name']
  readOnly.forEach(k => delete filtered[k])

  if (Object.keys(filtered).length === 0) {
    return res.status(400).json({ message: 'No editable fields provided for your role' })
  }

  try {
    const keys = Object.keys(filtered)
    const values = Object.values(filtered).map(v => (v === '' ? null : v))
    const setClause = keys.map((k, i) => `"${k}" = $${i + 1}`).join(', ')
    values.push(req.user.id)  // updated_by
    values.push(id)           // WHERE pillar_id

    await pool.query(
      `UPDATE pillar
          SET ${setClause},
              updated_at = NOW(),
              updated_by = $${values.length - 1}
        WHERE pillar_id = $${values.length}`,
      values
    )
    res.json({ message: 'Pillar updated successfully' })
  } catch (err) {
    console.error('UPDATE PILLAR ERROR:', err.message)
    res.status(500).json({ message: err.message })
  }
}

// ===========================
// SECTIONS  (read-only)
// ===========================
const getSections = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM section ORDER BY section_id')
    res.json(result.rows)
  } catch (err) {
    console.error('GET SECTIONS ERROR:', err.message)
    res.status(500).json({ message: err.message })
  }
}

// ===========================
// BOREHOLES  (read-only)
// ===========================
const getBoreholes = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM borehole ORDER BY borehole_id')
    res.json(result.rows)
  } catch (err) {
    console.error('GET BOREHOLES ERROR:', err.message)
    res.status(500).json({ message: err.message })
  }
}

module.exports = {
  getPillars,
  updatePillar,
  getSections,
  getBoreholes
}
