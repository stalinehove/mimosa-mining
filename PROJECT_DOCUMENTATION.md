# Mimosa Mining Geospatial Database — Full Project Documentation

**Project:** Pillar Reclamation Survey & Geospatial Analysis System
**Location:** Zvishavane, Zimbabwe (Mimosa Mining)
**Date Documented:** 2026-05-13
**Author:** Staline Hove

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Technology Stack](#2-technology-stack)
3. [Directory Structure](#3-directory-structure)
4. [Database Design](#4-database-design)
5. [Backend API](#5-backend-api)
6. [Authentication & Security](#6-authentication--security)
7. [Frontend Architecture](#7-frontend-architecture)
8. [Data Migration & Import Process](#8-data-migration--import-process)
9. [Machine Learning & Data Analysis](#9-machine-learning--data-analysis)
10. [Geospatial Data](#10-geospatial-data)
11. [Utility Scripts](#11-utility-scripts)
12. [End-to-End Workflow](#12-end-to-end-workflow)
13. [Environment Configuration](#13-environment-configuration)
14. [How to Run the Project](#14-how-to-run-the-project)
15. [Known Limitations & Future Work](#15-known-limitations--future-work)

---

## 1. Project Overview

The **Mimosa Mining Geospatial Database** is a full-stack web application built to manage, visualize, and analyze pillar reclamation survey data from an underground mine. The system integrates spatial data (pillar geometries, borehole locations, mine boundaries) with geological, geotechnical, and survey measurements into a single platform.

### Core Problem Being Solved

Underground mine pillars must be monitored and assessed to ensure structural safety before reclamation (removal). Previously, data was spread across multiple tables in a legacy database with inconsistent naming and no unified way to view or edit records. This system:

- Consolidates all data into a clean, role-aware database (staline_final_db)
- Provides an interactive map interface where pillars can be clicked and edited
- Applies machine learning (K-Means clustering) to classify each pillar's condition as Good, Fair, or Poor
- Enforces role-based access so each user type only edits the fields relevant to them

### User Roles

| Role | Responsibility | Editable Fields |
|------|----------------|-----------------|
| Surveyor | Spatial measurements, pillar dimensions | Easting, northing, elevation, width, length, height, depth, bord width |
| Geologist | Rock classification, borehole data | Lithology, borehole ID, rock mass strength, specific gravity, density, pillar strength, stress, cluster label, condition class |
| Miner | Extraction planning | UCS, Factor of Safety (FOS), extraction ratio |
| Admin | Full system management | All editable columns |

---

## 2. Technology Stack

### Backend
| Component | Technology | Version |
|-----------|------------|---------|
| Runtime | Node.js | LTS |
| Framework | Express.js | 5.2.1 |
| Database | PostgreSQL with PostGIS | 8.x client |
| Authentication | JSON Web Tokens (JWT) | 9.0.3 |
| Password Hashing | bcrypt | 6.0.0 |
| DB Driver | pg (node-postgres) | 8.20.0 |
| Environment | dotenv | 17.4.2 |
| CORS | cors | 2.8.6 |
| PDF Generation | pdfkit | 0.18.0 |
| Dev Server | nodemon | 3.1.14 |

### Frontend
| Component | Technology |
|-----------|------------|
| Markup | HTML5 |
| Styling | Tailwind CSS (CDN) |
| Interactivity | Vanilla JavaScript (ES6+) |
| Map Rendering | HTML5 Canvas 2D API |
| Geospatial Format | GeoJSON |
| Auth Storage | Browser localStorage |

### Data Analysis (Python)
| Library | Purpose |
|---------|---------|
| GeoPandas | Spatial data processing |
| pandas | Tabular data manipulation |
| scikit-learn | K-Means and Hierarchical clustering, PCA, StandardScaler |
| matplotlib | Result visualization |

### Database
- RDBMS: PostgreSQL with PostGIS extension
- Coordinate System: EPSG:4326 (WGS84)
- Spatial Types: geometry(Point, 4326), geometry(Polygon, 4326)

---

## 3. Directory Structure

```
database_final/
|
+-- backend/                          # Node.js server
|   +-- .env                          # Environment variables
|   +-- package.json                  # npm manifest and dependencies
|   +-- db.js                         # PostgreSQL connection pool setup
|   +-- server.js                     # Express app entry point
|   +-- import.js                     # One-time migration script
|   +-- convert.py                    # Shapefile to GeoJSON converter
|   +-- run_kmeans.py                 # K-Means runner (placeholder)
|   |
|   +-- routes/
|   |   +-- auth.js                   # POST /register, POST /login
|   |   +-- data.js                   # GET/PUT pillars, sections, boreholes
|   |
|   +-- controllers/
|   |   +-- authController.js         # register() and login() logic
|   |   +-- dataController.js         # CRUD + role-based filtering
|   |
|   +-- middleware/
|   |   +-- authMiddleware.js         # JWT verification, role enforcement
|   |
|   +-- check_db.js                   # List all tables and views
|   +-- check_schema.js               # Inspect v_pillar_full view
|   +-- check_schema2.js              # Column types and northing range
|   +-- check_constraint.js           # Verify condition_class constraint
|   +-- check_stratum.js              # Section table constraints
|   +-- check_users.js                # List all users with roles
|   +-- populate_sections.js          # Insert sections, assign pillars
|   +-- reset_passwords.js            # Password reset utility
|   +-- test_bcrypt.js                # bcrypt smoke test
|
+-- frontend/
|   +-- pages/
|   |   +-- landing.html              # Role selector splash page
|   |   +-- login.html                # Login form
|   |   +-- register.html             # Registration form
|   |   +-- dashboard.html            # Main workspace: map + tables
|   |   +-- map.html                  # Standalone map view
|   |
|   +-- js/
|   |   +-- main.js                   # Placeholder
|   |
|   +-- css/
|   |   +-- style.css                 # Placeholder (Tailwind used via CDN)
|   |
|   +-- data/
|       +-- pillars.geojson           # Pillar polygon geometries
|       +-- boundary.geojson          # Mine extent boundary polygon
|
+-- cluster_centroids.csv             # K-Means cluster statistics
+-- model_comparison.csv              # K-Means vs Hierarchical metrics
+-- pillar_classification_results.csv # Per-pillar condition classification
+-- cluster_visualisation.png
+-- pca_cluster_visualisation.png
+-- condition_by_section.png
+-- elbow_silhouette.png
+-- dendrogram.png
+-- pillar_kmeans_model.pkl
+-- pillar_pca.pkl
+-- pillar_scaler.pkl
```

---

## 4. Database Design

### Database Name: staline_final_db

The database has 3 core tables, 1 view, and uses PostGIS for spatial geometry storage.

---

### Table: app_user

Stores all registered users and their roles.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| user_id | SERIAL | PRIMARY KEY | Auto-incremented user identifier |
| username | VARCHAR | UNIQUE, NOT NULL | Login username |
| email | VARCHAR | UNIQUE, NOT NULL | Login email address |
| password_hash | VARCHAR | NOT NULL | bcrypt-hashed password |
| full_name | VARCHAR | | Display name |
| role | VARCHAR | CHECK IN (surveyor, geologist, miner, admin) | Access level |
| is_active | BOOLEAN | DEFAULT TRUE | Account enabled flag |
| last_login | TIMESTAMP | | Updated on each login |

---

### Table: section

Represents mine sections (physical areas of the mine).

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| section_id | INTEGER | PRIMARY KEY | Section identifier |
| section_name | VARCHAR | | Human-readable name e.g. North 5, South 5 |
| stratum | VARCHAR | | Geological stratum label e.g. North Bottom |

Populated Data: North 5 (stratum: North Bottom) and South 5 (stratum: South Bottom) inserted via populate_sections.js. Pillars are assigned to sections based on their northing coordinate midpoint.

---

### Table: borehole

Records borehole survey points used for geological correlation.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| borehole_id | INTEGER | PRIMARY KEY | Borehole identifier |
| borehole_name | VARCHAR | | Borehole label |
| easting | NUMERIC | | X-coordinate (local mine grid) |
| northing | NUMERIC | | Y-coordinate (local mine grid) |
| elevation | NUMERIC | | Z-coordinate (metres above datum) |
| depth_drilled | NUMERIC | | Total drill depth in metres |
| geom | geometry(Point, 4326) | | PostGIS point geometry |

---

### Table: pillar (Primary Table)

The main table holding all pillar data across survey, geological, geotechnical, and mining domains.

**Spatial / Identity Columns:**

| Column | Type | Description |
|--------|------|-------------|
| pillar_id | INTEGER, PK | Unique pillar identifier |
| easting | NUMERIC | X-coordinate of pillar centroid |
| northing | NUMERIC | Y-coordinate of pillar centroid |
| elevation | NUMERIC | Z-coordinate (elevation above datum) |
| geom | geometry(Polygon, 4326) | Pillar footprint polygon |
| area | NUMERIC | Generated column computed from geom via ST_Area() |

**Survey Columns (editable by Surveyor):**

| Column | Type | Description |
|--------|------|-------------|
| pillar_width | NUMERIC | Width of the pillar in metres |
| pillar_length | NUMERIC | Length of the pillar in metres |
| pillar_height | NUMERIC | Height of the pillar in metres |
| pillar_depth | NUMERIC | Depth below surface in metres |
| bord_width | NUMERIC | Width of the bord (gap between pillars) |

**Geological Columns (editable by Geologist):**

| Column | Type | Description |
|--------|------|-------------|
| lithology | VARCHAR | Rock type description |
| borehole_id | INTEGER, FK to borehole | Associated borehole reference |
| rock_mass_strength | NUMERIC | RMS value (MPa) |
| specific_gravity | NUMERIC | Density relative to water |
| mass_density | NUMERIC | Bulk density (t/m3) |
| pillar_strength | NUMERIC | Calculated pillar strength (MPa) |
| average_pillar_stress | NUMERIC | In-situ stress on pillar (MPa) |
| cluster_label | INTEGER | ML cluster assignment (0, 1, or 2) |
| condition_class | VARCHAR | CHECK: Good, Fair, or Poor |

**Geotechnical / Mining Columns (editable by Miner):**

| Column | Type | Description |
|--------|------|-------------|
| ucs | NUMERIC | Uniaxial Compressive Strength (MPa) |
| fos | NUMERIC | Factor of Safety (pillar_strength divided by average_pillar_stress) |
| extraction_ratio | NUMERIC | Percentage of ore extracted |

**Relationship and Audit Columns:**

| Column | Type | Description |
|--------|------|-------------|
| section_id | INTEGER, FK to section | Which mine section this pillar belongs to |
| created_at | TIMESTAMP | Record creation timestamp |
| updated_at | TIMESTAMP | Last modification timestamp |
| updated_by | INTEGER, FK to app_user | User who last edited this record |

---

### View: v_pillar_full

A denormalized view that joins pillar, section, borehole, and app_user to return all pillar data with human-readable names instead of foreign key IDs.

Purpose: Used by the frontend GET endpoint to return complete pillar records in one query.

Additional columns provided by the view:
- section_name (from section)
- stratum (from section)
- borehole_name (from borehole)

---

### Entity-Relationship Summary

```
app_user (1) -------- (M) pillar.updated_by
section  (1) -------- (M) pillar.section_id
borehole (1) -------- (M) pillar.borehole_id
pillar   (1) -- read via v_pillar_full (denormalized)
```

---

## 5. Backend API

The Express server runs on port 3000. All routes are prefixed with /api.

### Server Entry Point: backend/server.js

- Loads environment variables via dotenv
- Configures CORS (all origins accepted)
- Parses JSON request bodies
- Mounts route modules:
  - /api/auth  routes/auth.js
  - /api/data  routes/data.js

---

### Authentication Routes: /api/auth

#### POST /api/auth/register

Creates a new user account.

Request Body:
```json
{
  "username": "john_doe",
  "full_name": "John Doe",
  "email": "john@mine.com",
  "password": "secret123",
  "role": "surveyor"
}
```

Validation:
- All fields required
- Password minimum 6 characters
- Email and username must be unique
- Role must be one of: surveyor, geologist, miner, admin

Success Response (201):
```json
{ "message": "Account created successfully" }
```

Error Responses:
- 400: Missing fields, duplicate email/username, password too short
- 500: Database or server error

Implementation (authController.js):
1. Validate all fields present
2. Check for existing email/username in app_user
3. Hash password with bcrypt.hash(password, 10)
4. Insert into app_user table
5. Return success message

---

#### POST /api/auth/login

Authenticates a user and returns a JWT token.

Request Body:
```json
{
  "email": "john@mine.com",
  "password": "secret123",
  "role": "surveyor"
}
```

Success Response (200):
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "fullname": "John Doe",
    "email": "john@mine.com",
    "role": "surveyor"
  }
}
```

Error Responses:
- 400: User not found, wrong password, role mismatch
- 403: Account is inactive
- 500: Server error

Implementation (authController.js):
1. Look up user by email
2. Compare submitted password against password_hash using bcrypt.compare()
3. Check that submitted role matches the stored role
4. Check is_active flag
5. Update last_login timestamp
6. Sign JWT with payload { id, role, fullname } and 8-hour expiry
7. Return token + user object

---

### Data Routes: /api/data (all require JWT)

All data routes pass through the verifyToken middleware which:
1. Reads the authorization header
2. Verifies the JWT with the secret key
3. Attaches decoded payload (req.user) to the request

---

#### GET /api/data/pillars

Returns all pillar records from v_pillar_full.

Headers: authorization: JWT token

Success Response (200): Array of pillar objects with all columns from the view.

---

#### GET /api/data/sections

Returns all rows from the section table.

Headers: authorization: JWT token

Success Response (200): Array of { section_id, section_name, stratum } objects.

---

#### GET /api/data/boreholes

Returns all rows from the borehole table.

Headers: authorization: JWT token

Success Response (200): Array of borehole objects.

---

#### PUT /api/data/pillars/:id

Updates one or more fields on a specific pillar.

Headers: authorization: JWT token

URL Parameter: :id — the pillar_id of the pillar to update

Request Body example:
```json
{
  "pillar_width": 4.5,
  "bord_width": 3.2
}
```

Role-Based Column Restrictions (enforced server-side):

| Role | Allowed Columns |
|------|----------------|
| surveyor | easting, northing, elevation, pillar_width, pillar_length, pillar_height, pillar_depth, bord_width |
| geologist | lithology, borehole_id, rock_mass_strength, specific_gravity, mass_density, pillar_strength, average_pillar_stress, cluster_label, condition_class |
| miner | ucs, fos, extraction_ratio |
| admin | All of the above columns |

Read-only columns (never updatable): pillar_id, area, geom, created_at, updated_at, updated_by, section_name, stratum, borehole_name

Success Response (200):
```json
{ "message": "Pillar updated successfully" }
```

Error Responses:
- 400: No editable fields found for this role in the request body
- 401: Missing or invalid JWT token
- 500: Database error

Implementation logic:
1. Extract req.user.role from the verified JWT
2. Filter incoming request body columns against the allowed list for that role
3. If no valid columns remain, return 400
4. Build a parameterized UPDATE SQL query dynamically
5. Set updated_at = NOW() and updated_by = req.user.id automatically
6. Execute query against the pillar table

---

## 6. Authentication & Security

### Token-Based Authentication Flow

```
User opens landing.html
       |
       v
Clicks a role card (Surveyor / Geologist / Miner)
       |
       v  Stores role in localStorage
       |
       v
Redirected to login.html
       |
       v
Submits email + password
       |
       v
POST /api/auth/login
  +-- bcrypt.compare(password, hash)
  +-- role match check
  +-- JWT signed (8h expiry)
       |
       v
Token + user data stored in localStorage
       |
       v
Redirected to dashboard.html
       |
       v
All API calls include header: "authorization: token"
       |
       v
authMiddleware.js verifies token on every protected route
```

### Security Implementation Details

- Passwords: Hashed using bcrypt with 10 salt rounds. Plain-text passwords are never stored.
- JWT Secret: Stored in .env as JWT_SECRET. Tokens expire after 8 hours.
- Role Enforcement: Done server-side in the controller. Clients cannot bypass role restrictions by sending arbitrary column names.
- Account Status: is_active flag allows administrators to disable accounts without deleting them.
- CORS: Currently open (accepts all origins). Should be restricted in production.

---

## 7. Frontend Architecture

### Page Flow

```
landing.html  ->  (click role)  ->  login.html
                                        |
                                (successful login)
                                        |
                                        v
                                dashboard.html
                                  (main app)
                                        |
                                 (optional)
                                        v
                                 map.html
                              (standalone view)
```

---

### landing.html — Role Selector

Purpose: Entry point. Forces users to declare their role before logging in.

How it works:
1. Displays three role cards: Surveyor, Geologist, Miner
2. On click, stores the selected role string in localStorage
3. Redirects to login.html

---

### login.html — Login Form

Purpose: Authenticates the user and stores their session.

How it works:
1. Reads selectedRole from localStorage and displays it as a badge
2. If no role was set, redirects back to landing
3. On submit: validates inputs, POSTs to /api/auth/login
4. On success: stores token and user object in localStorage, redirects to dashboard

---

### register.html — Registration Form

Purpose: Creates new user accounts.

How it works:
1. Collects full name, username, email, password, confirm password
2. Role is read from localStorage
3. Client-side validation: password minimum 6 characters, passwords must match
4. POSTs to /api/auth/register
5. On success: shows success message and redirects to login after 2 seconds

---

### dashboard.html — Main Workspace

Purpose: Primary interface for viewing, selecting, and editing pillar data.

Layout: 50% left (interactive map) | 50% right (data tables)

#### Left Panel — Interactive Canvas Map

Rendering:
- On page load, fetches /data/pillars.geojson and /data/boundary.geojson
- All features are projected from GeoJSON coordinates into canvas pixel space
- Draws in this order: grid, boundary polygon, pillar polygons, labels on hover

Pillar Colors:
- Default: gray fill with dark border
- Hovered: orange highlight
- Selected: bright orange fill
- Analysis mode: green (Good), orange (Fair), red (Poor)

Interactions:
- Hover: Shows tooltip with Pillar ID and area
- Click: Selects pillar; highlights matching row in the right-panel table
- Ctrl/Shift + Click: Multi-select
- Mouse wheel: Zoom in/out
- Drag: Pan the map
- Search box: Enter pillar ID to center and select it on the map

#### Right Panel — Data Tables

Three tabs: Pillars | Sections | Boreholes

Pillar Table Features:
- Columns filtered by a HIDDEN set (internal columns excluded from display)
- Column order controlled by a PRIORITY array (pillar_id shown first)
- Search bar: Filters all visible rows by substring match
- Edit button: Opens the edit modal (shows only editable columns for current user's role)
- Export CSV: Downloads the currently filtered table as a .csv file
- Row selection: Clicking a row highlights the corresponding pillar on the canvas map

Edit Modal:
1. Opens with current pillar values pre-filled
2. Only shows input fields for columns the current user's role can edit
3. On submit: sends PUT /api/data/pillars/:id with changed values
4. Shows an animated toast notification for success or error
5. Refreshes the table data after a successful save

Analysis Mode:
- Analyse button fetches all pillars and reads their condition_class field
- Counts and displays Good/Fair/Poor totals
- Updates canvas rendering to color-code pillars by condition

---

### map.html — Standalone Map View

Purpose: Alternative view with larger map area and sidebar controls.

Layout: Narrow sidebar (left) | Full-width canvas (right)

Sidebar contains:
- User info display (name, role)
- Pillar search input
- Condition analysis button
- Legend
- Navigation controls

---

## 8. Data Migration & Import Process

### Background

The project began with a legacy database (Final_geospatial_db) that had four separate tables with inconsistent column names and duplicate entries. The migration script (backend/import.js) transferred all data into the clean staline_final_db schema.

### Migration Steps (Executed Once)

#### Step 1: Borehole Migration

Source table: BOREHOLES in Final_geospatial_db

Process:
1. Query old table with DISTINCT ON to remove duplicate entries
2. Map old column names (some had typos) to clean new names
3. Build PostGIS Point geometry: ST_SetSRID(ST_MakePoint(easting, northing), 4326)
4. Insert into borehole table using ON CONFLICT DO NOTHING

#### Step 2: Pillar Data Migration

Source tables (all JOINed on Pillar_id):
- Survey_pillar_measurements (spatial and dimension columns)
- Geological_table (lithology and rock properties)
- geotechnical_table (UCS, FOS, extraction ratio)

Process:
1. LEFT JOIN all four tables on Pillar_id
2. Extract all 24+ columns
3. Validate borehole_id FK: if the old borehole_id does not exist in the new borehole table, set it to NULL
4. condition_class set to NULL for all migrated records
5. Insert into pillar table

#### Step 3: Geometry Import

Source file: frontend/data/pillars.geojson

Process:
1. Load the GeoJSON file using Node.js fs.readFileSync
2. For each feature, extract the Pillar_id property and geometry object
3. Convert geometry to PostGIS: ST_SetSRID(ST_GeomFromGeoJSON($1), 4326)
4. Execute UPDATE pillar SET geom = $1 WHERE pillar_id = $2 for each record

#### Step 4: Section Assignment

Script: backend/populate_sections.js

1. Insert two sections: North 5 and South 5
2. Calculate the midpoint of all pillar northing values
3. Assign pillars with northing >= midpoint to North 5
4. Assign pillars with northing < midpoint to South 5
5. Update pillar.section_id accordingly

#### Step 5: Sequence Reset

After bulk insertion, PostgreSQL auto-increment sequences are reset to the current maximum value so new inserts do not conflict with imported IDs.

---

## 9. Machine Learning & Data Analysis

### Goal

Classify each pillar's structural condition as Good, Fair, or Poor using unsupervised clustering, since there were no pre-labeled condition categories in the original data.

### Feature Engineering

13 numerical features were selected for clustering:

| Feature | Domain | Description |
|---------|--------|-------------|
| pillar_width | Survey | Pillar width (m) |
| pillar_length | Survey | Pillar length (m) |
| pillar_height | Survey | Pillar height (m) |
| pillar_depth | Survey | Depth below surface (m) |
| bord_width | Survey | Gap between pillars (m) |
| ucs | Geotechnical | Uniaxial Compressive Strength (MPa) |
| fos | Geotechnical | Factor of Safety |
| rock_mass_strength | Geological | Rock Mass Strength (MPa) |
| extraction_ratio | Mining | Extraction ratio |
| pillar_strength | Geological | Calculated pillar strength (MPa) |
| average_pillar_stress | Geological | In-situ stress (MPa) |
| specific_gravity | Geological | Density ratio |
| mass_density | Geological | Bulk density (t/m3) |

### Preprocessing

1. Standardization: StandardScaler applied (zero mean, unit variance)
2. Dimensionality Reduction: PCA used for visualization (2D projection)
3. Models serialized to .pkl files for later inference

### Models Compared

K-Means Clustering (k=3):

| Metric | Score |
|--------|-------|
| Silhouette Score | 0.4714 |
| Davies-Bouldin Index | 0.84 (lower is better) |
| Calinski-Harabasz | 77.09 (higher is better) |

Hierarchical Clustering (Ward linkage, k=3):

| Metric | Score |
|--------|-------|
| Silhouette Score | 0.4175 |
| Davies-Bouldin Index | 0.9826 |
| Calinski-Harabasz | 68.73 |

Winner: K-Means performed better on all three metrics and was selected.

---

### Cluster Interpretation and Condition Mapping

| Cluster | Condition | Count | Key Characteristics |
|---------|-----------|-------|---------------------|
| Cluster 1 | Good | 39 | Large pillars, FOS approx 7.11, low pillar stress approx 14.81 MPa |
| Cluster 0 | Fair | 135 | Smaller pillars, FOS approx 3.42, moderate stress approx 23.59 MPa |
| Cluster 2 | Poor | 22 | Extremely high stress (>143,000 MPa), negligible FOS approx 0.0006 |

Total Pillars Classified: 196

---

### Visualization Outputs

| File | Description |
|------|-------------|
| cluster_visualisation.png | Scatter plot of pillars colored by cluster |
| pca_cluster_visualisation.png | PCA 2D projection showing cluster separation |
| condition_by_section.png | Bar chart of Good/Fair/Poor counts per mine section |
| elbow_silhouette.png | Elbow method and silhouette plots used to select k=3 |
| dendrogram.png | Hierarchical clustering dendrogram for Ward linkage |

---

### Result Integration into Database

After running the Python analysis:
1. pillar_classification_results.csv contains each pillar's cluster_label and condition_class
2. The cluster_label (0/1/2) and condition_class (Good/Fair/Poor) are written back into the pillar table
3. The dashboard Analyse button reads these values to color the map

---

## 10. Geospatial Data

### File: frontend/data/pillars.geojson

GeoJSON FeatureCollection containing one Feature per pillar.

Feature Structure:
```json
{
  "type": "Feature",
  "properties": {
    "Pillar_id": "3E311A",
    "Area_sm": 39.4,
    "Length": 8.131,
    "Elevation": 911.19,
    "Lithology": "...",
    "Section": "South 5"
  },
  "geometry": {
    "type": "Polygon",
    "coordinates": [
      [[x1, y1], [x2, y2], [x3, y3], [x1, y1]]
    ]
  }
}
```

The coordinate ring is closed (first and last point are the same). Coordinates are stored as EPSG:4326.

### File: frontend/data/boundary.geojson

A GeoJSON polygon representing the overall mine boundary. Used for visual context on the canvas map, drawn as an outline before the pillar polygons are rendered.

### Canvas Coordinate Transform

The frontend converts GeoJSON coordinates to canvas pixel coordinates:
1. Calculate the bounding box (min/max easting, min/max northing) across all features
2. Determine the scale factor to fit the bounding box within the canvas dimensions
3. Center the viewport on the bounding box centroid
4. Apply user pan offset and zoom multiplier
5. Flip the Y axis (canvas Y increases downward; northing increases upward)

---

## 11. Utility Scripts

All scripts are run from the backend/ directory with: node scriptname.js

| Script | Purpose | When to Use |
|--------|---------|-------------|
| check_db.js | Lists all tables and views in staline_final_db | Verify DB structure during setup |
| check_schema.js | Prints the SQL definition of v_pillar_full | Debug view queries |
| check_schema2.js | Shows column types, nullable flags, northing range | Verify schema after migration |
| check_constraint.js | Prints the condition_class CHECK constraint definition | Confirm valid values |
| check_stratum.js | Inspects section table constraints | Debug section assignments |
| check_users.js | Lists all users with role, is_active, last_login | Admin user audit |
| populate_sections.js | Inserts North 5 / South 5 sections and assigns pillars | Run once after DB creation |
| reset_passwords.js | Resets user passwords | Account recovery |
| test_bcrypt.js | Tests bcrypt hash/compare functionality | Diagnose auth issues |
| import.js | Full migration from Final_geospatial_db to staline_final_db | Run once during initial setup |

---

## 12. End-to-End Workflow

### Initial Setup (Done Once)

```
1. Create PostgreSQL database: staline_final_db
2. Enable PostGIS: CREATE EXTENSION postgis;
3. Run schema SQL to create tables, view, constraints
4. Run: node backend/populate_sections.js
5. Run: node backend/import.js
6. Run: node backend/server.js
```

### Typical Surveyor Session

```
1. Open landing.html -> click Surveyor
2. Log in with email and password
3. dashboard.html loads, map renders all pillars from pillars.geojson
4. Table tab shows all pillars fetched from GET /api/data/pillars
5. Click a pillar on the map -> row highlights in table (and vice versa)
6. Click Edit on a row -> modal opens with surveyor-editable fields
7. Change values e.g. adjust pillar_width -> click Save
8. PUT /api/data/pillars/:id is called -> DB updated -> toast shows success
9. Click Export CSV to download filtered table
10. Click Analyse to see condition color overlay on map
```

### Typical Geologist Session

Same as above but the Edit modal shows geological fields:
- lithology, rock_mass_strength, specific_gravity, mass_density, pillar_strength, average_pillar_stress, borehole_id, cluster_label, condition_class

Geologists would typically:
1. Review ML results in pillar_classification_results.csv
2. Use the Edit modal to enter condition_class values per pillar
3. Use Analyse button to visualize the Good/Fair/Poor distribution

---

## 13. Environment Configuration

File: backend/.env

```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=staline_final_db
DB_USER=postgres
DB_PASSWORD=
JWT_SECRET=mimosa_mining_secret_key
PORT=3000
```

Note: This file must not be committed to version control in a production environment. The JWT_SECRET should be a long, random string in production.

### Database Connection: backend/db.js

 Creates a PostgreSQL connection pool using pg.Pool with the above credentials. All queries across the application use this shared pool for efficient connection reuse.

---

## 14. How to Run the Project

### Prerequisites

- Node.js (v18+)
- PostgreSQL (v13+) with PostGIS extension
- Python 3.8+ with geopandas, scikit-learn, pandas, matplotlib (for ML analysis only)

### Steps

```bash
# 1. Install backend dependencies
cd backend
npm install

# 2. Create the database and schema in PostgreSQL
# Run your CREATE TABLE / CREATE VIEW SQL scripts

# 3. Configure environment
# Edit backend/.env with your DB credentials

# 4. Run initial data setup (once only)
node populate_sections.js
node import.js

# 5. Start the server
npm start
# OR
node server.js

# 6. Open the frontend
# Open frontend/pages/landing.html in a browser
# No build step needed - plain HTML/CSS/JS
```

### Verifying the Setup

```bash
node check_db.js       # Should list pillar, section, borehole, app_user tables
node check_schema2.js  # Should show column types and a northing range
node check_users.js    # Should list any registered users
```

---

## 15. Known Limitations & Future Work

### Current Limitations

| Issue | Description |
|-------|-------------|
| No pagination | All pillars load at once, may be slow for very large datasets |
| CORS open | Accepts requests from any origin, needs restriction in production |
| HTTP only | No HTTPS configured, must add TLS for production |
| No audit log | No record of what values were before an update |
| No tests | No unit, integration, or end-to-end tests |
| condition_class is NULL on import | ML results must be manually written back into DB |
| run_kmeans.py is empty | Python ML runner script was not completed |
| No API schema docs | No Swagger/OpenAPI specification |

### Suggested Future Improvements

1. Pagination / Lazy Loading: Load pillars in pages or only load the visible area
2. HTTPS + Restricted CORS: Essential before any production deployment
3. Audit Table: Track before/after values for every pillar edit
4. Automated ML Pipeline: Complete run_kmeans.py to auto-classify new pillars
5. Unit Tests: Add Jest tests for controllers and middleware
6. Export to PDF: pdfkit is already installed, wire up a PDF report endpoint
7. Multi-Section Filter: Allow filtering the map and table by section
8. Mobile Responsive: The layout is currently desktop-only

---

End of Documentation
