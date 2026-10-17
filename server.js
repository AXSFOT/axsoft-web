require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');

const db = require('./db/init'); // crea tablas y siembra admin si hace falta

const app = express();
const PORT = process.env.PORT || 4100;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.set('trust proxy', 1); // detrás de Nginx

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
  secret: process.env.SESSION_SECRET || 'cambia-esto',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 8, httpOnly: true, sameSite: 'lax' } // 8 horas
}));

app.use('/', require('./routes/public')(db));
app.use('/admin', require('./routes/admin')(db));

app.use((req, res) => res.status(404).send('Página no encontrada'));

app.listen(PORT, () => {
  console.log(`Axsoft web corriendo en http://localhost:${PORT}`);
});
