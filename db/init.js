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

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  );
`);

// Valores por defecto de la página de inicio (solo se cargan si no existen)
const defaults = {
  anota_destacado: '1',   // 1 = Anotá aparece primero y con el cartel "Nuevo"
  anota_url: '',          // dirección pública de Anotá (si está vacía, el botón abre WhatsApp)
  anota_precio: '5.999'   // precio mensual que se muestra
};
const insSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
Object.entries(defaults).forEach(([k, v]) => insSetting.run(k, v));

db.getSettings = () => {
  const out = { ...defaults };
  db.prepare('SELECT key, value FROM settings').all().forEach(r => { out[r.key] = r.value; });
  return out;
};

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
