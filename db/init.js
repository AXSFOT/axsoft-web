// Crea las tablas si no existen y siembra el usuario admin desde .env
// Se corre solo (npm run seed) o automáticamente al arrancar el server.
require('dotenv').config();
const path = require('path');
const bcrypt = require('bcrypt');
const Database = require('better-sqlite3');

const db = new Database(path.join(__dirname, 'database.sqlite'));

db.exec(`
  CREATE TABLE IF NOT EXISTS admin_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    tag TEXT,
    stat TEXT,
    stat_label TEXT,
    description TEXT,
    tags TEXT,
    image TEXT,
    position INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    url TEXT,
    logo TEXT,
    position INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

const user = process.env.ADMIN_USER || 'admin';
const pass = process.env.ADMIN_PASSWORD || 'axsoft';

const existing = db.prepare('SELECT id FROM admin_users WHERE username = ?').get(user);
if (!existing) {
  db.prepare('INSERT INTO admin_users (username, password_hash) VALUES (?, ?)').run(user, bcrypt.hashSync(pass, 10));
  console.log(`[seed] usuario admin creado: ${user}`);
} else {
  console.log('[seed] el usuario admin ya existe, no se modifica');
}

module.exports = db;
