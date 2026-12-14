const express = require('express');
const router = express.Router();

module.exports = function (db) {
  router.get('/', (req, res) => {
    const projects = db.prepare('SELECT * FROM projects ORDER BY position ASC, created_at DESC').all();
    const clients = db.prepare('SELECT * FROM clients ORDER BY position ASC, created_at ASC').all();
    res.render('index', { projects, clients, settings: db.getSettings() });
  });
  return router;
};
