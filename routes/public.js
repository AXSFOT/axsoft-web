const express = require('express');
const router = express.Router();
const { SITE_URL, SISTEMAS, porSlug } = require('../lib/sitio');

module.exports = function (db) {
  router.get('/', (req, res) => {
    const projects = db.prepare('SELECT * FROM projects ORDER BY position ASC, created_at DESC').all();
    const clients = db.prepare('SELECT * FROM clients ORDER BY position ASC, created_at ASC').all();
    res.render('index', { projects, clients, settings: db.getSettings(), site: SITE_URL });
  });

  // Una página por sistema: /anota, /gestion, /agencias, /cuentas, /axofood
  router.get('/:slug', (req, res, next) => {
    const sis = porSlug[req.params.slug];
    if (!sis) return next();
    res.render('sistema', { sis, sistemas: SISTEMAS, settings: db.getSettings(), site: SITE_URL });
  });

  router.get('/robots.txt', (req, res) => {
    res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
  });

  router.get('/sitemap.xml', (req, res) => {
    const hoy = new Date().toISOString().slice(0, 10);
    const urls = [{ loc: `${SITE_URL}/`, pri: '1.0' }].concat(SISTEMAS.map(s => ({ loc: `${SITE_URL}/${s.slug}`, pri: '0.8' })));
    res.type('application/xml').send(
      '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      urls.map(u => `  <url><loc>${u.loc}</loc><lastmod>${hoy}</lastmod><priority>${u.pri}</priority></url>`).join('\n') +
      '\n</urlset>\n');
  });

  return router;
};
