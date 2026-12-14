# axsoft-web

## Diseño nuevo (2027)

- Portada con piezas 3D que caen, se apilan y se arrastran (motor de física propio, sin librerías).
- Cada sistema con su color: Anotá violeta, Axsoft Gestión azul y turquesa, Axof Agencias y Axof Cuentas rojo/negro/blanco, AxoFood turquesa. El fondo cambia de color al bajar.
- Demos que se tocan: voz de Anotá, punto de venta con modo distribuidora, comparador sistema interno / catálogo de Agencias, cuenta corriente de Axof Cuentas, pantalla de cocina de AxoFood y «Armá tu abono» que arma el mensaje de WhatsApp.
- **Panel → Página de inicio**: prendés o apagás «Destacar Anotá» (cartel «Nuevo» y su sección primero), cargás la dirección de Anotá y su precio.

### Para que te encuentren en Google (diciembre 2026)

- Una página por sistema, con su título, descripción, preguntas frecuentes e imagen para compartir:
  `/anota`, `/gestion`, `/agencias`, `/cuentas` y `/axofood`. Los textos están en `lib/sitio.js`.
- `/robots.txt` y `/sitemap.xml` se generan solos. El panel `/admin` queda fuera de Google.
- Datos para Google (schema.org): negocio en Catamarca, cada sistema como aplicación y sus preguntas frecuentes.
- Imágenes para compartir en `public/img/og/` (1200×630).
- El dominio se toma de `SITE_URL` en el `.env`. Si no está, usa `https://www.axsfot.com.ar`.

### Cómo actualizar desde la versión anterior

Reemplazá `views/`, `public/css/`, `public/js/`, `routes/`, `db/init.js` y agregá `public/img/anota/`. No toques `db/database.sqlite` ni `public/uploads/`. La tabla nueva `settings` se crea sola al arrancar. Después: `pm2 restart axsoft-web`.

El número de WhatsApp está al principio de `views/index.ejs` (`WA_NUM`).

Web institucional de Axsoft + mini panel para cargar proyectos con foto.
Mismo stack que el resto de tus sistemas: Node 20, Express 4, SQLite (better-sqlite3), EJS, PM2, Nginx.

- Web pública: `/`
- Panel: `/admin` (login con usuario y clave, guardados con bcrypt)
- Base de datos: `db/database.sqlite` (se crea sola al primer arranque)
- Fotos subidas: `public/uploads/`

## 1. Subirlo al repo (desde tu PC)

```bash
cd axsoft-web
git init && git add . && git commit -m "web institucional axsoft"
git remote add origin <URL-de-tu-repo>
git push -u origin main
```

El `.gitignore` ya deja afuera `node_modules`, `.env`, la base y las fotos.

## 2. Instalarlo en la VPS (primera vez)

```bash
cd /var/www
git clone <URL-de-tu-repo> axsoft-web
cd axsoft-web
npm install --omit=dev

cp .env.example .env
nano .env
```

En `.env` cambiá **sí o sí**:

- `SESSION_SECRET`: una cadena larga al azar (`openssl rand -hex 32` te la genera)
- `ADMIN_USER` y `ADMIN_PASSWORD`: tu usuario y clave del panel
- `PORT`: elegí un puerto libre. Mirá cuáles usan tus otras apps con `pm2 list` y `ss -tlnp`. Viene en 4100.

Levantarlo con PM2:

```bash
pm2 start server.js --name axsoft-web
pm2 save
```

Probá que responda: `curl -I http://localhost:4100`

Importante: el usuario admin se crea **una sola vez**, la primera vez que arranca. Si después cambiás `ADMIN_PASSWORD` en el `.env`, no se actualiza. Si te olvidás la clave, borrá el usuario con
`sqlite3 db/database.sqlite "DELETE FROM admin_users;"` y reiniciá (`pm2 restart axsoft-web`) para que se cree de nuevo con lo que tengas en `.env`.

## 3. Dominio con Nginx + SSL

Primero apuntá el dominio (registro A) a `108.165.120.183`. Después:

```bash
sudo nano /etc/nginx/sites-available/axsoft-web
```

```nginx
server {
    server_name TUDOMINIO.com www.TUDOMINIO.com;

    client_max_body_size 5M;   # para poder subir fotos

    location / {
        proxy_pass http://127.0.0.1:4100;   # el mismo PORT del .env
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/axsoft-web /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d TUDOMINIO.com -d www.TUDOMINIO.com
```

Sin el `client_max_body_size`, Nginx corta las fotos de más de 1MB.

## 4. Actualizar después (sin tocar las demás apps ni la base)

```bash
cd /var/www/axsoft-web
git pull
npm install --omit=dev
pm2 restart axsoft-web
```

`git pull` no toca la base ni las fotos porque están en el `.gitignore`.

## Notas

- **Disco/RAM**: tu VPS tiene ~1GB de RAM y poco disco libre. Esta app consume poco, pero las fotos se acumulan en `public/uploads/`. Subilas ya comprimidas (el límite es 4MB por foto).
- **Sesiones**: se guardan en memoria. Si reiniciás la app con PM2 tenés que volver a loguearte en el panel (la web pública no se afecta).
- **Probar en tu PC**: `npm install`, copiá `.env.example` a `.env`, `npm start` y abrí `http://localhost:4100`.
