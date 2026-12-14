const express = require('express');
const bcrypt = require('bcrypt');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

const uploadDir = path.join(__dirname, '..', 'public', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    cb(null, `proj-${Date.now()}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 4 * 1024 * 1024 }, // 4MB
  fileFilter: (req, file, cb) => {
    const ok = ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(path.extname(file.originalname).toLowerCase());
    cb(ok ? null : new Error('Formato de imagen no permitido'), ok);
  }
});

// Envuelve multer para que un error de subida no tire el server
const uploadOne = (req, res, next) => {
  upload.single('image')(req, res, (err) => {
    if (err) return res.status(400).send(`Error al subir la imagen: ${err.message}. <a href="/admin">Volver</a>`);
    next();
  });
};

const removeLocalImage = (img) => {
  if (img && img.startsWith('/uploads/')) {
    fs.unlink(path.join(__dirname, '..', 'public', img), () => {});
  }
};

module.exports = function (db) {
  // El panel no aparece en Google
  router.use((req, res, next) => { res.set('X-Robots-Tag', 'noindex, nofollow'); next(); });


  // ---- login ----
  router.get('/login', (req, res) => {
    if (req.session.isAdmin) return res.redirect('/admin');
    res.render('admin/login', { error: null });
  });

  router.post('/login', (req, res) => {
    const { username, password } = req.body;
    const user = db.prepare('SELECT * FROM admin_users WHERE username = ?').get(username || '');
    if (!user || !bcrypt.compareSync(password || '', user.password_hash)) {
      return res.render('admin/login', { error: 'Usuario o contraseña incorrectos.' });
    }
    req.session.isAdmin = true;
    req.session.username = user.username;
    res.redirect('/admin');
  });

  router.post('/logout', (req, res) => {
    req.session.destroy(() => res.redirect('/admin/login'));
  });

  // ---- dashboard ----
  router.get('/', requireAdmin, (req, res) => {
    const projects = db.prepare('SELECT * FROM projects ORDER BY position ASC, created_at DESC').all();
    const clients = db.prepare('SELECT * FROM clients ORDER BY position ASC, created_at ASC').all();
    res.render('admin/dashboard', { projects, clients, settings: db.getSettings(), username: req.session.username });
  });

  // ---- crear ----
  router.post('/projects', requireAdmin, uploadOne, (req, res) => {
    const { title, tag, stat, statLabel, description, tags } = req.body;
    if (!title || !title.trim()) return res.redirect('/admin');
    const image = req.file ? `/uploads/${req.file.filename}` : null;
    // position al final: max + 1
    const next = db.prepare('SELECT COALESCE(MAX(position), 0) + 1 AS n FROM projects').get().n;
    db.prepare(`
      INSERT INTO projects (title, tag, stat, stat_label, description, tags, image, position)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(title.trim(), tag || '', stat || '', statLabel || '', description || '', tags || '', image, next);
    res.redirect('/admin');
  });

  // ---- editar ----
  router.post('/projects/:id', requireAdmin, uploadOne, (req, res) => {
    const { id } = req.params;
    const { title, tag, stat, statLabel, description, tags } = req.body;
    const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
    if (!existing || !title || !title.trim()) return res.redirect('/admin');

    let image = existing.image;
    if (req.file) {
      removeLocalImage(existing.image);
      image = `/uploads/${req.file.filename}`;
    }
    db.prepare(`
      UPDATE projects SET title=?, tag=?, stat=?, stat_label=?, description=?, tags=?, image=? WHERE id=?
    `).run(title.trim(), tag || '', stat || '', statLabel || '', description || '', tags || '', image, id);
    res.redirect('/admin');
  });

  // ---- eliminar ----
  router.post('/projects/:id/delete', requireAdmin, (req, res) => {
    const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
    if (existing) removeLocalImage(existing.image);
    db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
    res.redirect('/admin');
  });

  // ---- reordenar ----
  router.post('/projects/:id/move', requireAdmin, (req, res) => {
    const all = db.prepare('SELECT id FROM projects ORDER BY position ASC, created_at DESC').all();
    const idx = all.findIndex(p => String(p.id) === String(req.params.id));
    const swap = req.body.dir === 'up' ? idx - 1 : idx + 1;
    if (idx === -1 || swap < 0 || swap >= all.length) return res.redirect('/admin');
    [all[idx], all[swap]] = [all[swap], all[idx]];
    // reasigna posiciones 1..n (evita problemas si había posiciones repetidas)
    const upd = db.prepare('UPDATE projects SET position=? WHERE id=?');
    db.transaction(() => all.forEach((p, i) => upd.run(i + 1, p.id)))();
    res.redirect('/admin');
  });

  // ================= CLIENTES (carrusel de logos) =================
  const cleanUrl = (u) => {
    u = (u || '').trim();
    if (!u) return '';
    return /^https?:\/\//i.test(u) ? u : 'https://' + u; // evita javascript: y similares
  };

  router.post('/clients', requireAdmin, uploadOne, (req, res) => {
    const name = (req.body.name || '').trim();
    if (!name) { if (req.file) removeLocalImage(`/uploads/${req.file.filename}`); return res.redirect('/admin#clientes'); }
    const logo = req.file ? `/uploads/${req.file.filename}` : null;
    const next = db.prepare('SELECT COALESCE(MAX(position), 0) + 1 AS n FROM clients').get().n;
    db.prepare('INSERT INTO clients (name, url, logo, position) VALUES (?, ?, ?, ?)')
      .run(name, cleanUrl(req.body.url), logo, next);
    res.redirect('/admin#clientes');
  });

  router.post('/clients/:id/delete', requireAdmin, (req, res) => {
    const existing = db.prepare('SELECT * FROM clients WHERE id = ?').get(req.params.id);
    if (existing) removeLocalImage(existing.logo);
    db.prepare('DELETE FROM clients WHERE id = ?').run(req.params.id);
    res.redirect('/admin#clientes');
  });

  router.post('/clients/:id/move', requireAdmin, (req, res) => {
    const all = db.prepare('SELECT id FROM clients ORDER BY position ASC, created_at ASC').all();
    const idx = all.findIndex(c => String(c.id) === String(req.params.id));
    const swap = req.body.dir === 'left' ? idx - 1 : idx + 1;
    if (idx === -1 || swap < 0 || swap >= all.length) return res.redirect('/admin#clientes');
    [all[idx], all[swap]] = [all[swap], all[idx]];
    const upd = db.prepare('UPDATE clients SET position=? WHERE id=?');
    db.transaction(() => all.forEach((c, i) => upd.run(i + 1, c.id)))();
    res.redirect('/admin#clientes');
  });

  // ================= PÁGINA DE INICIO (Anotá destacado) =================
  router.post('/settings', requireAdmin, (req, res) => {
    const precio = String(req.body.anota_precio || '').replace(/[^0-9.,]/g, '').slice(0, 12);
    const vals = {
      anota_destacado: req.body.anota_destacado ? '1' : '0',
      anota_url: cleanUrl(req.body.anota_url),
      anota_precio: precio || '5.999'
    };
    const up = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
    db.transaction(() => Object.entries(vals).forEach(([k, v]) => up.run(k, v)))();
    res.redirect('/admin#inicio');
  });

  return router;
};
