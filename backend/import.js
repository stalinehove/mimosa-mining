/**
 * Database-to-database migration script.
 * Reads from: Final_geospatial_db  (old schema, 4 tables)
 * Writes to:  staline_final_db     (new schema, pillar + borehole)
 *
 * Run once:  node import.js
 * Safe to re-run — ON CONFLICT DO NOTHING skips already-imported rows.
 *
 * Step 1: boreholes        old BOREHOLES       → new borehole
 * Step 2: pillars (data)   old survey+geo+tech → new pillar  (joined query)
 * Step 3: pillar geometry  pillars.geojson     → pillar.geom
 * Step 4: reset sequences  so future INSERTs don't collide
 */

require('dotenv').config()
const path = require('path')
const fs   = require('fs')
const { Pool } = require('pg')

// ── Two pool connections ───────────────────────────────────────────────────────
const BASE = {
  host:     process.env.DB_HOST,
  port:     process.env.DB_PORT,
  user:     process.env.DB_USER,
  password: process.env.DB_PASSWORD,
}
const oldPool = new Pool({ ...BASE, database: 'Final_geospatial_db' })
const newPool = new Pool({ ...BASE, database: 'staline_final_db' })

// ── Step 1: Boreholes ─────────────────────────────────────────────────────────
async function migrateBoreholes() {
  console.log('\n[1/4] Migrating boreholes…')

  // DISTINCT ON keeps one row per Borehole_id in case of duplicates
  const { rows } = await oldPool.query(`
    SELECT DISTINCT ON ("Borehole_id")
      "Borehole_id"        AS borehole_id,
      "Borehole_name"      AS borehole_name,
      "x_coodinate"        AS easting,
      "y_coordinate"       AS northing,
      "Borehole_elevation" AS elevation,
      "Borehole_depth"     AS depth_drilled
    FROM geospatial_db."BOREHOLES"
    ORDER BY "Borehole_id"
  `)

  let ok = 0, bad = 0
  for (const r of rows) {
    try {
      // $3/$4 are passed again as $7/$8 so ST_MakePoint gets unambiguous float8 params
      await newPool.query(`
        INSERT INTO borehole
          (borehole_id, borehole_name, easting, northing, elevation, depth_drilled, geom)
        VALUES
          ($1, $2, $3, $4, $5, $6,
           ST_SetSRID(ST_MakePoint($7::float8, $8::float8), 4326))
        ON CONFLICT (borehole_id) DO NOTHING
      `, [r.borehole_id, r.borehole_name, r.easting, r.northing, r.elevation, r.depth_drilled,
          r.easting, r.northing])
      ok++
    } catch (err) {
      console.error(`  ✗ borehole ${r.borehole_id}: ${err.message}`)
      bad++
    }
  }
  console.log(`  → inserted=${ok}  skipped/errors=${bad}`)
}

// ── Step 2: Pillars (tabular data) ────────────────────────────────────────────
async function migratePillars() {
  console.log('\n[2/4] Migrating pillar data (survey + geological + geotechnical)…')

  // One query joins all four old tables.
  // Column aliases map old typo-laden names → clean new names.
  const { rows } = await oldPool.query(`
    SELECT
      s."Pillar_id"             AS pillar_id,
      s.x_coordinate            AS easting,
      s.y_coordinate            AS northing,
      s."pillar _elavation"     AS elevation,
      s."Pillar_height"         AS pillar_height,
      s."Pillar_length"         AS pillar_length,
      s."Pillar_area"           AS area,
      s."Pillar_width"          AS pillar_width,
      s."Pillar_depth"          AS pillar_depth,
      s.bord_width              AS bord_width,
      s.cluster                 AS cluster_label,
      s.condition_label         AS condition_class,
      g."Lithology"             AS lithology,
      g."Avarage_pilar_stresss" AS average_pillar_stress,
      g."pillar strength"       AS pillar_strength,
      g."rock _mass _strength"  AS rock_mass_strength,
      g."specifc_gravity"       AS specific_gravity,
      g."mass_desity"           AS mass_density,
      gt."UCS"                  AS ucs,
      gt."FOS"                  AS fos,
      gt."Extraction_ratio"     AS extraction_ratio,
      b."Borehole_id"           AS borehole_id
    FROM      geospatial_db."Survey_pillar_measurements" s
    LEFT JOIN geospatial_db."Geological_table"           g  ON s."Pillar_id" = g."Pillar_id"
    LEFT JOIN geospatial_db."geotechnical_table"         gt ON s."Pillar_id" = gt."Pillar_id"
    LEFT JOIN geospatial_db."BOREHOLES"                  b  ON s."Pillar_id" = b."Pillar_id"
  `)

  // Collect imported borehole IDs so we can null out missing FK references
  const { rows: bhRows } = await newPool.query('SELECT borehole_id FROM borehole')
  const importedBoreholes = new Set(bhRows.map(r => r.borehole_id))

  let ok = 0, bad = 0
  for (const r of rows) {
    const boreholeId = importedBoreholes.has(r.borehole_id) ? r.borehole_id : null
    try {
      // 'area' is GENERATED ALWAYS AS in the new schema — never insert it manually
      await newPool.query(`
        INSERT INTO pillar (
          pillar_id,
          easting, northing, elevation,
          pillar_height, pillar_length, pillar_width, pillar_depth, bord_width,
          cluster_label, condition_class,
          lithology,
          average_pillar_stress, pillar_strength, rock_mass_strength,
          specific_gravity, mass_density,
          ucs, fos, extraction_ratio,
          borehole_id
        ) VALUES (
          $1,
          $2,  $3,  $4,
          $5,  $6,  $7,  $8,  $9,
          $10, $11,
          $12,
          $13, $14, $15,
          $16, $17,
          $18, $19, $20,
          $21
        )
        ON CONFLICT (pillar_id) DO NOTHING
      `, [
        r.pillar_id,
        r.easting          ?? null, r.northing        ?? null, r.elevation       ?? null,
        r.pillar_height    ?? null, r.pillar_length    ?? null,
        r.pillar_width     ?? null, r.pillar_depth     ?? null, r.bord_width      ?? null,
        r.cluster_label    ?? null, null,                        // condition_class: old data uses cluster labels, not Good/Fair/Poor
        r.lithology        ?? null,
        r.average_pillar_stress ?? null, r.pillar_strength ?? null, r.rock_mass_strength ?? null,
        r.specific_gravity ?? null, r.mass_density     ?? null,
        r.ucs ?? null, r.fos ?? null, r.extraction_ratio ?? null,
        boreholeId,
      ])
      ok++
    } catch (err) {
      console.error(`  ✗ pillar ${r.pillar_id}: ${err.message}`)
      bad++
    }
  }
  console.log(`  → inserted=${ok}  skipped/errors=${bad}`)
}

// ── Step 3: Pillar geometries from GeoJSON ────────────────────────────────────
async function importGeometries() {
  console.log('\n[3/4] Importing pillar geometries from pillars.geojson…')

  const geojsonPath = path.join(__dirname, '../frontend/data/pillars.geojson')
  if (!fs.existsSync(geojsonPath)) {
    console.warn('  ⚠  pillars.geojson not found — geometry import skipped')
    return
  }

  const gj = JSON.parse(fs.readFileSync(geojsonPath, 'utf8'))
  let ok = 0, missing = 0, bad = 0

  for (const feat of gj.features) {
    const pid = feat.properties?.Pillar_id
    if (!pid || feat.geometry?.type !== 'Polygon') { missing++; continue }

    try {
      const res = await newPool.query(`
        UPDATE pillar
           SET geom = ST_SetSRID(ST_GeomFromGeoJSON($1), 4326)
         WHERE pillar_id = $2
      `, [JSON.stringify(feat.geometry), pid])

      if (res.rowCount > 0) ok++
      else missing++
    } catch (err) {
      console.error(`  ✗ geom ${pid}: ${err.message}`)
      bad++
    }
  }
  console.log(`  → updated=${ok}  not found in db=${missing}  errors=${bad}`)
}

// ── Step 4: Reset sequences so future auto-inserts don't conflict ─────────────
async function resetSequences() {
  console.log('\n[4/4] Resetting PostgreSQL sequences…')
  try {
    await newPool.query(`
      SELECT setval(
        pg_get_serial_sequence('borehole', 'borehole_id'),
        COALESCE((SELECT MAX(borehole_id) FROM borehole), 1),
        true
      )
    `)
    console.log('  → borehole sequence reset ✓')
  } catch {
    console.log('  → borehole_id is not a SERIAL — no sequence to reset (OK)')
  }
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function run() {
  try {
    await migrateBoreholes()
    await migratePillars()
    await importGeometries()
    await resetSequences()
    console.log('\n✅  Migration complete.\n')
  } catch (err) {
    console.error('\n💥  Fatal:', err.message)
    process.exit(1)
  } finally {
    await oldPool.end()
    await newPool.end()
  }
}

run()
