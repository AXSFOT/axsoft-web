/* =========================================================
   Axsoft · interacciones
   - motor de física propio (sin librerías) para las piezas de la portada y la caja del abono
   - el fondo cambia al color del sistema que estás viendo
   - demos: voz de Anotá, punto de venta de Gestión, comparador de Agencias,
     cuenta corriente de Axof Cuentas y cocina de AxoFood
   ========================================================= */
(function () {
  'use strict';
  var doc = document.documentElement;
  doc.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var rand = function (a, b) { return a + Math.random() * (b - a); };
  var money = function (n) { return '$' + Math.round(n).toLocaleString('es-AR'); };
  function onVisible(el, cb, opts) {
    if (!el) return;
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(function (es) { es.forEach(function (e) { cb(e.isIntersecting); }); }, opts || { threshold: 0.25 }).observe(el);
  }

  /* ---------------- header y menú ---------------- */
  var top = $('[data-top]'), menuBtn = $('[data-menu]'), nav = $('#nav');
  if (menuBtn) {
    var setMenu = function (open) {
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      nav.classList.toggle('open', open);
      document.body.classList.toggle('menu-open', open);
    };
    menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
    $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  }

  /* ---------------- color según la sección ---------------- */
  var themed = $$('main [data-theme], footer[data-theme]');
  var metaTheme = $('meta[name="theme-color"]');
  var themeColor = { light: '#F4F6FA', anota: '#5B4BFF', gestion: '#1B4FD8', agencias: '#14161A', food: '#0E9F8E', ink: '#12141A' };
  var waFloat = $('.wa-float'), hero = $('.hero');
  var ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var y = window.innerHeight * 0.42, t = null;
      for (var i = 0; i < themed.length; i++) {
        var r = themed[i].getBoundingClientRect();
        if (r.top <= y && r.bottom > y) { t = themed[i].getAttribute('data-theme'); break; }
      }
      if (t && doc.getAttribute('data-theme') !== t) {
        doc.setAttribute('data-theme', t);
        if (metaTheme) metaTheme.setAttribute('content', themeColor[t] || '#F4F6FA');
      }
      if (top) top.classList.toggle('scrolled', window.scrollY > 20);
      if (waFloat) waFloat.classList.toggle('show', !hero || hero.getBoundingClientRect().bottom < window.innerHeight * 0.4);
      steps();
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  /* ---------------- título: letras que caen ---------------- */
  var title = $('[data-drop]');
  if (title && !reduce) {
    var words = title.textContent.trim().split(/\s+/), i = 0;
    title.setAttribute('aria-label', title.textContent.trim());
    title.innerHTML = words.map(function (w) {
      return '<span class="w" aria-hidden="true">' + w.split('').map(function (c) {
        var r = (Math.random() * 50 - 25).toFixed(0);
        return '<span class="ch" style="--i:' + (i++) + ';--r:' + r + 'deg">' + c + '</span>';
      }).join('') + '</span>';
    }).join(' ');
  }

  /* =========================================================
     Motor de física (círculos con rebote, fricción y giro)
     ========================================================= */
  function World(el, opts) {
    this.el = el; this.bodies = []; this.g = opts.g || 2600; this.rest = opts.rest || 0.32;
    this.running = false; this.last = 0; this.drag = null; this.onTap = opts.onTap;
    this.resize();
    var self = this;
    window.addEventListener('resize', function () { self.resize(); });
    this.loop = function (t) {
      if (!self.running) return;
      var dt = Math.min(0.1, (t - (self.last || t)) / 1000); self.last = t;
      self.acc = (self.acc || 0) + dt; var n = 0;
      while (self.acc >= 1 / 120 && n++ < 14) { self.step(1 / 120); self.acc -= 1 / 120; }
      self.render();
      requestAnimationFrame(self.loop);
    };
    this.bindPointer();
  }
  World.prototype.resize = function () { var r = this.el.getBoundingClientRect(); this.w = r.width; this.h = r.height; };
  World.prototype.start = function () { if (this.running) return; this.running = true; this.last = 0; requestAnimationFrame(this.loop); };
  World.prototype.stop = function () { this.running = false; };
  World.prototype.add = function (b) {
    b.vx = b.vx || 0; b.vy = b.vy || 0; b.a = b.a || rand(-1, 1); b.va = b.va || rand(-2, 2);
    b.m = b.r * b.r; b.el.style.width = b.el.style.height = (b.r * 2) + 'px';
    this.el.appendChild(b.el); this.bodies.push(b); b.el._body = b;
    return b;
  };
  World.prototype.remove = function (b) {
    var i = this.bodies.indexOf(b); if (i > -1) this.bodies.splice(i, 1);
    b.el.classList.add(b.el.classList.contains('tok') ? 'out' : 'gone');
    setTimeout(function () { b.el.remove(); }, 500);
  };
  World.prototype.step = function (dt) {
    var B = this.bodies, w = this.w, h = this.h, e = this.rest, i, j, b;
    for (i = 0; i < B.length; i++) {
      b = B[i];
      if (b === this.drag) {
        var nx = b.x + (b.tx - b.x) * 0.45, ny = b.y + (b.ty - b.y) * 0.45;
        b.vx = (nx - b.x) / dt * 0.6; b.vy = (ny - b.y) / dt * 0.6; b.x = nx; b.y = ny; b.va *= 0.9;
      } else {
        b.vy += this.g * dt; b.vx *= 0.999;
        b.x += b.vx * dt; b.y += b.vy * dt;
      }
      b.a += b.va * dt;
      if (b.y + b.r > h) { b.y = h - b.r; if (b.vy > 0) b.vy = -b.vy * e; if (Math.abs(b.vy) < 30) b.vy = 0; b.vx *= 0.94; b.va = b.vx / b.r; }
      if (b.x - b.r < 0) { b.x = b.r; if (b.vx < 0) b.vx = -b.vx * e; }
      if (b.x + b.r > w) { b.x = w - b.r; if (b.vx > 0) b.vx = -b.vx * e; }
      if (b.y < -h * 2) { b.y = -h * 2; b.vy = 0; }
      if (!isFinite(b.x) || !isFinite(b.y)) { b.x = w / 2; b.y = -b.r; b.vx = b.vy = 0; }
      b.va = clamp(b.va, -20, 20);
    }
    for (var it = 0; it < 3; it++) {
      for (i = 0; i < B.length; i++) for (j = i + 1; j < B.length; j++) {
        var p = B[i], q = B[j], dx = q.x - p.x, dy = q.y - p.y, rr = p.r + q.r, d2 = dx * dx + dy * dy;
        if (d2 >= rr * rr || d2 === 0) continue;
        var d = Math.sqrt(d2), nx2 = dx / d, ny2 = dy / d, ov = rr - d;
        var ip = p === this.drag ? 0 : 1 / p.m, iq = q === this.drag ? 0 : 1 / q.m, s = ip + iq;
        if (!s) continue;
        p.x -= nx2 * ov * ip / s; p.y -= ny2 * ov * ip / s; q.x += nx2 * ov * iq / s; q.y += ny2 * ov * iq / s;
        if (it) continue;
        var rvx = q.vx - p.vx, rvy = q.vy - p.vy, vn = rvx * nx2 + rvy * ny2;
        if (vn > 0) continue;
        var jn = -(1 + e) * vn / s;
        p.vx -= jn * nx2 * ip; p.vy -= jn * ny2 * ip; q.vx += jn * nx2 * iq; q.vy += jn * ny2 * iq;
        // fricción tangencial (frena el deslizamiento y lo convierte en giro)
        var tx = -ny2, ty = nx2, vt = rvx * tx + rvy * ty;
        var jt = clamp(-vt / s, -jn * 0.4, jn * 0.4);
        p.vx -= jt * tx * ip; p.vy -= jt * ty * ip; q.vx += jt * tx * iq; q.vy += jt * ty * iq;
        p.va += vt * 0.004; q.va -= vt * 0.004;
      }
    }
  };
  World.prototype.render = function () {
    for (var i = 0; i < this.bodies.length; i++) {
      var b = this.bodies[i];
      b.el.style.transform = 'translate3d(' + (b.x - b.r).toFixed(1) + 'px,' + (b.y - b.r).toFixed(1) + 'px,0)';
      if (b.inner) {
        b.inner.style.transform = b.kind === 'cube'
          ? 'rotateZ(' + b.a.toFixed(3) + 'rad) rotateX(-24deg) rotateY(' + (b.a * 0.8 + 0.7).toFixed(3) + 'rad)'
          : 'rotate(' + b.a.toFixed(3) + 'rad)';
      }
    }
  };
  World.prototype.bindPointer = function () {
    var self = this, el = this.el, down = null;
    el.addEventListener('pointerdown', function (e) {
      var t = e.target.closest('.pc,.tok'); if (!t || !t._body) return;
      e.preventDefault();
      var r = el.getBoundingClientRect(), b = t._body;
      self.drag = b; b.tx = e.clientX - r.left; b.ty = e.clientY - r.top;
      down = { x: e.clientX, y: e.clientY, t: performance.now(), el: t };
      t.classList.add('drag');
      try { t.setPointerCapture(e.pointerId); } catch (_) {}
      self.start();
    });
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
      if (self.drag) { self.drag.tx = px; self.drag.ty = py; return; }
      if (e.pointerType !== 'mouse') return;
      // con el mouse, empujás las piezas al pasar
      var mvx = e.movementX || 0, mvy = e.movementY || 0;
      self.bodies.forEach(function (b) {
        var dx = b.x - px, dy = b.y - py, d = Math.sqrt(dx * dx + dy * dy), R = b.r + 40;
        if (d < R && d > 0) { var f = (1 - d / R); b.vx += (dx / d * 300 + mvx * 25) * f; b.vy += (dy / d * 300 + mvy * 25) * f - 60 * f; b.va += mvx * 0.02; self.start(); }
      });
    });
    var up = function (e) {
      if (!self.drag) return;
      var b = self.drag; self.drag = null;
      if (down) {
        down.el.classList.remove('drag');
        var moved = Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y);
        if (moved < 8 && performance.now() - down.t < 350 && self.onTap) self.onTap(b);
      }
      down = null;
      b.vx = clamp(b.vx, -2500, 2500); b.vy = clamp(b.vy, -2500, 2500);
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  };

  /* ---------------- piezas de la portada ---------------- */
  var pit = $('[data-pit]');
  if (pit) {
    var SYSTEMS = [
      { kind: 'cube', c: '#5B4BFF', label: 'Anotá', to: '#anota' },
      { kind: 'cube', c: '#1B4FD8', label: 'Gestión', to: '#gestion' },
      { kind: 'cube', c: '#C1121F', label: 'Agencias', to: '#agencias' },
      { kind: 'cube', c: '#14161A', label: 'Cuentas', to: '#cuentas' },
      { kind: 'ball', c: '#0E9F8E', label: 'AxoFood', to: '#axofood' }
    ];
    var EXTRA = [
      { kind: 'ball', c: '#FFFFFF', t: '#12141A' }, { kind: 'ring', c: '#5B4BFF' }, { kind: 'cube', c: '#22D3EE' },
      { kind: 'ball', c: '#B04DFF' }, { kind: 'ring', c: '#C1121F' }, { kind: 'cube', c: '#2DD4BF' },
      { kind: 'ball', c: '#1B4FD8' }, { kind: 'cube', c: '#FFFFFF', t: '#12141A' }, { kind: 'ring', c: '#0E9F8E' },
      { kind: 'ball', c: '#14161A' }, { kind: 'cube', c: '#B04DFF' }, { kind: 'ball', c: '#22D3EE', t: '#0F1F3D' },
      { kind: 'ring', c: '#14161A' }, { kind: 'cube', c: '#C1121F' }, { kind: 'ball', c: '#5B4BFF' },
      { kind: 'cube', c: '#0E9F8E' }, { kind: 'ball', c: '#C1121F' }
    ];
    var world = new World(pit, {
      onTap: function (b) {
        if (!b.to) { b.vy = -1400; b.va = rand(-12, 12); return; }
        var target = $(b.to); if (target) target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
      }
    });
    var base = function () { return clamp(Math.min(world.w, world.h) * 0.062, 28, 58); };
    // en pantallas anchas las piezas caen sobre la derecha para no tapar el texto
    var spawnX = function (r) { var wide = world.w > 1000, a = wide ? world.w * 0.48 : r; return rand(a, world.w - r); };
    var makePiece = function (spec, big) {
      var r = base() * (big ? 1.35 : rand(0.62, 1.05)), el = document.createElement('div'), inner, s;
      el.className = 'pc';
      if (spec.label) { el.setAttribute('role', 'link'); el.title = 'Ir a ' + spec.label; }
      if (spec.kind === 'cube') {
        s = r * 1.58; inner = document.createElement('div'); inner.className = 'cube';
        inner.style.cssText = '--s:' + s + 'px;--c:' + spec.c + ';--t:' + (spec.t || '#fff') + ';left:' + (r - s / 2) + 'px;top:' + (r - s / 2) + 'px;width:' + s + 'px;height:' + s + 'px;inset:auto';
        for (var k = 0; k < 6; k++) { var f = document.createElement('i'); if (spec.label && (k === 0 || k === 1)) f.textContent = spec.label; inner.appendChild(f); }
      } else if (spec.kind === 'ball') {
        inner = document.createElement('div'); inner.className = 'ball';
        inner.style.cssText = '--s:' + (r * 2) + 'px;--c:' + spec.c + ';--t:' + (spec.t || '#fff');
        if (spec.label) inner.innerHTML = '<span>' + spec.label + '</span>';
      } else {
        inner = document.createElement('div'); inner.className = 'ring';
        inner.style.cssText = '--s:' + (r * 2) + 'px;--c:' + spec.c;
      }
      el.appendChild(inner);
      var sh = document.createElement('span'); sh.className = 'shadow'; el.appendChild(sh);
      return world.add({ el: el, inner: inner, kind: spec.kind, r: r, x: spawnX(r), y: -r - rand(0, world.h * 0.6), to: spec.to, label: spec.label, vx: rand(-120, 120) });
    };
    var mobile = window.innerWidth < 700;
    var nExtra = mobile ? 8 : 14;
    var queue = SYSTEMS.map(function (s) { return [s, true]; }).concat(EXTRA.slice(0, nExtra).map(function (s) { return [s, false]; }));
    queue.sort(function () { return Math.random() - 0.5; });

    if (reduce) {
      // sin animación: las piezas aparecen ya apoyadas
      queue.forEach(function (q, i) { var b = makePiece(q[0], q[1]); b.x = (i + 0.5) * world.w / queue.length; b.y = world.h - b.r; });
      for (var n = 0; n < 240; n++) world.step(1 / 60);
      world.render();
    } else {
      var spawnAt = 900;
      queue.forEach(function (q, i) { setTimeout(function () { makePiece(q[0], q[1]); world.start(); }, spawnAt + i * 110); });
      onVisible(hero, function (v) { if (v) world.start(); else world.stop(); }, { threshold: 0 });
    }
    var more = $('[data-more]');
    if (more) more.addEventListener('click', function () {
      for (var m = 0; m < 5; m++) {
        (function (m) { setTimeout(function () { makePiece(EXTRA[Math.floor(Math.random() * EXTRA.length)], false); world.start(); }, m * 90); })(m);
      }
      var extras = world.bodies.filter(function (b) { return !b.label; });
      while (world.bodies.length > (mobile ? 26 : 42) && extras.length) world.remove(extras.shift());
    });
  }

  /* ---------------- aparición de bloques grandes ---------------- */
  $$('.win, .split, .kds, .ledger, .phone-stage, .box-col, .sys-index, .shots-frame').forEach(function (el) {
    el.setAttribute('data-rise', '');
    onVisible(el, function (v) { if (v) el.classList.add('in'); }, { threshold: 0.12 });
  });

  /* ---------------- Anotá: demo de voz y celular ---------------- */
  var voice = $('[data-voice]');
  if (voice) {
    var PH = [
      { t: 'Gasté 15 mil en el súper', f: [['Tipo', 'Gasto'], ['Monto', '$15.000'], ['Categoría', 'Supermercado'], ['Fecha', 'Hoy']] },
      { t: 'El lunes a las 10 tengo turno con el médico', f: [['Tipo', 'Recordatorio'], ['Qué', 'Turno con el médico'], ['Cuándo', 'Lunes, 10:00'], ['Aviso', '1 hora antes']] },
      { t: 'Quiero gastar como máximo 100 mil en delivery', f: [['Tipo', 'Presupuesto'], ['Categoría', 'Delivery'], ['Tope', '$100.000 por mes'], ['Aviso', 'Al 80% y al 100%']] },
      { t: 'Compré una heladera en 12 cuotas de 85 mil', f: [['Tipo', 'Compra en cuotas'], ['Cuotas', '12 de $85.000'], ['Total', '$1.020.000'], ['Primera', 'El mes que viene']] }
    ];
    var vText = $('[data-voice-text]', voice), vCard = $('[data-voice-card]', voice), vFields = $('[data-voice-fields]', voice), vQ = $('.voice-q', voice);
    var vi = 0, vTimer = null, vOn = false;
    var showPhrase = function () {
      clearTimeout(vTimer);
      var p = PH[vi % PH.length]; vi++;
      voice.classList.add('listening'); vText.textContent = '';
      vQ.textContent = 'Escuchando…'; vCard.classList.add('wait');
      vFields.innerHTML = p.f.map(function () { return '<dt><i class="sk"></i></dt><dd><i class="sk"></i></dd>'; }).join('');
      if (reduce) { vText.textContent = '«' + p.t + '»'; fill(p); return; }
      var k = 0;
      (function type() {
        vText.textContent = '«' + p.t.slice(0, k) + (k >= p.t.length ? '»' : '');
        if (k++ <= p.t.length) { vTimer = setTimeout(type, 42); return; }
        voice.classList.remove('listening');
        vTimer = setTimeout(function () { fill(p); vTimer = setTimeout(function () { if (vOn) showPhrase(); }, 3600); }, 350);
      })();
    };
    var fill = function (p) {
      vFields.innerHTML = p.f.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('');
      vQ.textContent = '¿Está correcto?'; vCard.classList.remove('wait');
    };
    fill(PH[0]); vText.textContent = '«' + PH[0].t + '»'; vi = 1;
    $('.voice-mic', voice).addEventListener('click', showPhrase);
    onVisible(voice, function (v) { vOn = v; if (v && !reduce) vTimer = setTimeout(showPhrase, 1200); else clearTimeout(vTimer); });
  }
  var stage = $('[data-phone]');
  if (stage) {
    var phone = $('.phone', stage), imgs = $$('.phone-screen img', stage), tabs = $$('.phone-tabs button', stage), cur = 0, auto = true;
    var show = function (n) {
      cur = n; imgs.forEach(function (im, i) { im.classList.toggle('on', i === n); });
      tabs.forEach(function (t, i) { t.setAttribute('aria-selected', i === n ? 'true' : 'false'); });
    };
    tabs.forEach(function (t, i) { t.addEventListener('click', function () { auto = false; show(i); }); });
    setInterval(function () { if (auto && !document.hidden) show((cur + 1) % imgs.length); }, 3800);
    if (!reduce) {
      stage.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var r = stage.getBoundingClientRect();
        phone.style.setProperty('--ry', (((e.clientX - r.left) / r.width - 0.5) * 36).toFixed(1) + 'deg');
        phone.style.setProperty('--rx', ((0.5 - (e.clientY - r.top) / r.height) * 22).toFixed(1) + 'deg');
      });
      stage.addEventListener('pointerleave', function () { phone.style.removeProperty('--ry'); phone.style.removeProperty('--rx'); });
      window.addEventListener('scroll', function () {
        var r = stage.getBoundingClientRect(), p = (r.top + r.height / 2) / window.innerHeight - 0.5;
        if (Math.abs(p) < 1) phone.style.setProperty('--ry', (-18 + p * 40).toFixed(1) + 'deg');
      }, { passive: true });
    }
  }

  /* ---------------- Gestión: punto de venta ---------------- */
  var pos = $('[data-pos]');
  if (pos) {
    var CAT = {
      kiosco: ['Kiosco', [['Alfajor triple', 1200], ['Gaseosa 1,5 L', 2600], ['Agua mineral', 1100], ['Papas fritas', 1900], ['Chicles', 600], ['Turrón', 450]]],
      almacen: ['Almacén', [['Yerba 1 kg', 4800], ['Azúcar 1 kg', 1500], ['Fideos 500 g', 1300], ['Aceite 1,5 L', 3900], ['Leche 1 L', 1450], ['Pan lactal', 2800]]],
      ferreteria: ['Ferretería', [['Tornillos x100', 3200], ['Látex 4 L', 18500], ['Cinta aisladora', 900], ['Taladro percutor', 89000], ['Llave térmica', 7800], ['Silicona', 3400]]],
      polirrubro: ['Polirrubro', [['Pilas AA x4', 3600], ['Cargador USB', 6500], ['Cuaderno', 2900], ['Detergente', 1800], ['Lámpara LED', 2200], ['Encendedor', 900]]],
      ropa: ['Ropa', [['Remera algodón', 14000], ['Jean clásico', 39000], ['Buzo frisa', 32000], ['Medias x3', 6000], ['Campera', 69000], ['Gorra', 12000]]],
      libreria: ['Librería', [['Resma A4', 7900], ['Lapiceras x10', 4500], ['Carpeta 3 anillos', 5200], ['Cuaderno', 2900], ['Fibras x12', 6100], ['Plasticola', 1300]]]
    };
    var list = $('[data-pos-list]'), ticket = $('[data-pos-ticket]'), total = $('[data-pos-total]'), ok = $('[data-pos-ok]');
    var titleEl = $('[data-pos-title]'), listName = $('[data-pos-list-name]'), distri = $('[data-distri]');
    var rubro = 'kiosco', cart = [];
    var price = function (p) { return distri.checked ? Math.round(p * 0.82 / 10) * 10 : p; };
    var draw = function () {
      var c = CAT[rubro];
      titleEl.textContent = 'Punto de venta · ' + c[0] + (distri.checked ? ' · Distribuidora' : '');
      listName.textContent = distri.checked ? 'Lista mayorista' : 'Lista minorista';
      pos.classList.toggle('distri', distri.checked);
      list.innerHTML = c[1].map(function (p, i) {
        return '<button type="button" class="pos-item" data-i="' + i + '"><b>' + p[0] + '</b>' +
          (distri.checked ? '<s>' + money(p[1]) + '</s><em>x12</em>' : '') + '<span>' + money(price(p[1])) + '</span></button>';
      }).join('');
      drawTicket();
    };
    var drawTicket = function () {
      if (!cart.length) { ticket.innerHTML = '<li class="empty">Tocá un producto para sumarlo</li>'; total.textContent = '$0'; return; }
      var sum = 0;
      ticket.innerHTML = cart.map(function (it) {
        var u = price(it.p), q = distri.checked ? it.q * 12 : it.q; sum += u * q;
        return '<li><span>' + q + ' × ' + it.n + '</span><b>' + money(u * q) + '</b></li>';
      }).join('');
      total.textContent = money(sum);
    };
    list.addEventListener('click', function (e) {
      var b = e.target.closest('.pos-item'); if (!b) return;
      var p = CAT[rubro][1][+b.getAttribute('data-i')], f = cart.filter(function (x) { return x.n === p[0]; })[0];
      if (f) f.q++; else cart.push({ n: p[0], p: p[1], q: 1 });
      if (cart.length > 5) cart.shift();
      ok.textContent = ''; drawTicket();
    });
    $$('[data-rubros] button').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('[data-rubros] button').forEach(function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
        rubro = b.getAttribute('data-r'); cart = []; ok.textContent = ''; draw();
      });
    });
    distri.addEventListener('change', draw);
    $('[data-pos-bill]').addEventListener('click', function () {
      if (!cart.length) { ok.textContent = 'Sumá al menos un producto para facturar.'; return; }
      ok.textContent = 'Factura ' + (distri.checked ? 'A' : 'B') + ' emitida. CAE ' + String(Date.now()).slice(-14);
      setTimeout(function () { cart = []; drawTicket(); }, 2200);
    });
    draw();
    // muestra sola un par de productos la primera vez
    onVisible(pos, function (v) {
      if (!v || pos._demo || reduce) return; pos._demo = true;
      [0, 2, 0].forEach(function (i, k) { setTimeout(function () { if (cart.length < 3) { var b = list.children[i]; if (b) b.click(); } }, 900 + k * 500); });
    });
  }

  /* ---------------- Agencias: comparador ---------------- */
  var split = $('[data-split]');
  if (split) {
    var handle = $('[data-split-handle]', split), dragging = false;
    var setX = function (pct) { pct = clamp(pct, 4, 96); split.style.setProperty('--x', pct + '%'); handle.setAttribute('aria-valuenow', Math.round(pct)); };
    var fromEvent = function (e) { var r = split.getBoundingClientRect(); setX((e.clientX - r.left) / r.width * 100); };
    handle.addEventListener('pointerdown', function (e) { dragging = true; handle.setPointerCapture(e.pointerId); e.preventDefault(); });
    handle.addEventListener('pointermove', function (e) { if (dragging) fromEvent(e); });
    handle.addEventListener('pointerup', function () { dragging = false; });
    split.addEventListener('click', function (e) { if (e.target !== handle && !handle.contains(e.target)) fromEvent(e); });
    handle.addEventListener('keydown', function (e) {
      var v = +handle.getAttribute('aria-valuenow');
      if (e.key === 'ArrowLeft') { setX(v - 5); e.preventDefault(); }
      if (e.key === 'ArrowRight') { setX(v + 5); e.preventDefault(); }
    });
    onVisible(split, function (v) {
      if (!v || split._demo || reduce) return; split._demo = true;
      var t0 = null;
      (function sweep(t) {
        if (dragging) return;
        if (!t0) t0 = t; var p = (t - t0) / 2600; if (p > 1) { setX(50); return; }
        setX(50 + Math.sin(p * Math.PI * 2) * 30); requestAnimationFrame(sweep);
      })(performance.now());
    }, { threshold: 0.5 });
  }

  /* ---------------- Axof Cuentas: cuenta corriente ---------------- */
  var ledger = $('[data-ledger]');
  if (ledger) {
    var rows = $$('[data-ledger-rows] li', ledger), bal = $('[data-ledger-bal]', ledger);
    var play = function () {
      var saldo = 0;
      rows.forEach(function (li) { li.classList.remove('in'); });
      ledger.classList.remove('done');
      rows.forEach(function (li, k) {
        setTimeout(function () {
          li.classList.add('in');
          var amt = +li.getAttribute('data-amt'); saldo = k === 0 ? 12400000 : saldo + amt;
          bal.textContent = money(saldo);
          if (k === rows.length - 1) ledger.classList.add('done');
        }, reduce ? 0 : 300 + k * 650);
      });
    };
    onVisible(ledger, function (v) { if (v && !ledger._played) { ledger._played = true; play(); } }, { threshold: 0.4 });
  }

  /* ---------------- AxoFood: pantalla de cocina ---------------- */
  var kds = $('[data-kds]');
  if (kds) {
    var cols = [0, 1, 2].map(function (i) { return $('[data-col="' + i + '"]', kds); });
    var mode = 'salon', seq = 12, tickets = [], kTimer = null;
    var ITEMS = ['2 Hamburguesa doble', '1 Papas con cheddar', '1 Milanesa napolitana', '6 Empanadas de carne', '1 Pizza muzzarella', '1 Ensalada César', '2 Lomitos completos', '1 Flan casero'];
    var OBS = ['SIN CEBOLLA', 'SIN SAL', 'PUNTO JUGOSO', null, null];
    var label = function (t) { return mode === 'salon' ? 'Mesa ' + t.mesa : '#' + String(t.n).padStart(3, '0'); };
    var color = function (m) { return m < 5 ? '#16A34A' : m < 10 ? '#F59E0B' : '#DC2626'; };
    var newTicket = function (min) {
      seq++;
      var t = { n: seq, mesa: 1 + (seq * 7) % 14, min: min || 0, col: 0, items: [ITEMS[seq % ITEMS.length], ITEMS[(seq * 3 + 1) % ITEMS.length]], obs: OBS[seq % OBS.length] };
      t.el = document.createElement('div'); t.el.className = 'tk';
      tickets.push(t); return t;
    };
    var paint = function (t) {
      t.el.style.setProperty('--tc', color(t.min));
      t.el.innerHTML = '<div class="tk-h"><b>' + label(t) + '</b><span>' + t.min + ' min</span></div><ul><li>' + t.items.join('</li><li>') + '</li></ul>' + (t.obs ? '<span class="obs">' + t.obs + '</span>' : '');
      if (t.el.parentNode !== cols[t.col]) { cols[t.col].appendChild(t.el); }
    };
    [[3, 0], [7, 1], [12, 1], [1, 2]].forEach(function (a) { var t = newTicket(a[0]); t.col = a[1]; });
    tickets.forEach(paint);
    var tick = function () {
      tickets.forEach(function (t) { t.min++; });
      var r = Math.random();
      if (r < 0.4) { var a = tickets.filter(function (t) { return t.col === 0; })[0]; if (a) a.col = 1; }
      else if (r < 0.75) { var b = tickets.filter(function (t) { return t.col === 1; }).sort(function (x, y) { return y.min - x.min; })[0]; if (b) b.col = 2; }
      var done = tickets.filter(function (t) { return t.col === 2; });
      if (done.length > 2) { var old = done[0]; old.el.remove(); tickets.splice(tickets.indexOf(old), 1); }
      if (tickets.filter(function (t) { return t.col === 0; }).length < 2 && Math.random() < 0.6) newTicket(0);
      tickets.forEach(paint);
    };
    onVisible(kds, function (v) { clearInterval(kTimer); if (v && !reduce) kTimer = setInterval(tick, 1700); });
    $$('[data-food-mode] button').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('[data-food-mode] button').forEach(function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
        mode = b.getAttribute('data-m'); tickets.forEach(paint);
      });
    });
  }

  /* ---------------- Armá tu abono ---------------- */
  var boxEl = $('[data-box]');
  if (boxEl) {
    var box = new World(boxEl, { g: 2200, rest: 0.4, onTap: function (b) { b.vy = -1100; b.va = rand(-10, 10); } });
    var empty = $('[data-box-empty]'), reco = $('[data-reco]'), send = $('[data-abono-send]');
    var WA = send.getAttribute('data-wa');
    var RECO = {
      'un comercio': ['Axsoft Gestión, con facturación electrónica y vidriera online.', 'Gestión', '#1B4FD8'],
      'una distribuidora': ['Axsoft Gestión en modo distribuidora: listas mayoristas, remitos y pedidos.', 'Gestión', '#1B4FD8'],
      'una agencia de autos': ['Axof Agencias con su catálogo público, y Axof Cuentas para las cuentas corrientes.', 'Agencias', '#C1121F'],
      'un restaurante o bar': ['AxoFood, con pantalla de cocina y carta QR.', 'AxoFood', '#0E9F8E'],
      'un perfil profesional': ['Una web profesional con turnos online.', 'Web', '#12141A'],
      'un emprendimiento': ['Una tienda online o un catálogo digital, y tus mensajes de WhatsApp automatizados.', 'Tienda', '#FF8A1F'],
      'mis finanzas personales': ['Anotá: tus gastos y tu agenda con la voz.', 'Anotá', '#5B4BFF']
    };
    var tengo = null, tengoTok = null, needs = {};
    var light = function (hex) { var n = parseInt(hex.slice(1), 16); return ((n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) > 160; };
    var token = function (text, c, big) {
      var r = clamp(box.w * (big ? 0.15 : 0.11), big ? 50 : 36, big ? 74 : 56), el = document.createElement('div');
      el.className = 'tok'; el.textContent = text;
      el.style.cssText = '--c:' + c + ';--t:' + (light(c) ? '#12141A' : '#fff') + ';font-size:' + Math.round(r * (text.length > 7 ? 0.27 : 0.32)) + 'px';
      empty.style.opacity = 0;
      var b = box.add({ el: el, r: r, x: rand(r, box.w - r), y: -r, vx: rand(-200, 200) });
      b.inner = null; box.start();
      return b;
    };
    var update = function () {
      var list = Object.keys(needs);
      reco.textContent = tengo ? RECO[tengo][0] : (list.length ? 'Contanos qué tenés y te decimos qué sistema te conviene.' : 'Elegí qué tenés para ver qué sistema te conviene.');
      var msg = 'Hola Axsoft! ' + (tengo ? 'Tengo ' + tengo + '. ' : '') + (list.length ? 'Necesito: ' + list.join(', ') + '. ' : '') + (tengo || list.length ? '¿Me cuentan cómo sería el abono?' : 'Quiero armar mi abono.');
      send.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg);
      if (!box.bodies.length) empty.style.opacity = 1;
    };
    $$('[data-tengo] button').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('[data-tengo] button').forEach(function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
        tengo = b.getAttribute('data-v');
        if (tengoTok) box.remove(tengoTok);
        tengoTok = token(RECO[tengo][1], RECO[tengo][2], true);
        update();
      });
    });
    $$('[data-necesito] button').forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.getAttribute('data-v'), on = b.getAttribute('aria-pressed') !== 'true';
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        if (on) needs[v] = token(b.getAttribute('data-s'), b.getAttribute('data-c'));
        else { box.remove(needs[v]); delete needs[v]; }
        update();
      });
    });
    onVisible(boxEl, function (v) { if (v && box.bodies.length) box.start(); if (!v) box.stop(); }, { threshold: 0 });
    update();
  }

  /* ---------------- capturas reales + vista en grande ---------------- */
  var lb = $('[data-lightbox]'), lbImg = $('[data-lightbox-img]');
  $$('[data-shots]').forEach(function (box) {
    var tabs = $$('[role="tab"]', box), panes = $$('.shots-img', box);
    var pick = function (n, focus) {
      tabs.forEach(function (t, i) { t.setAttribute('aria-selected', i === n ? 'true' : 'false'); t.tabIndex = i === n ? 0 : -1; });
      panes.forEach(function (p, i) { p.hidden = i !== n; p.classList.toggle('on', i === n); });
      if (focus) tabs[n].focus();
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { pick(i); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { pick((i + 1) % tabs.length, true); e.preventDefault(); }
        if (e.key === 'ArrowLeft') { pick((i - 1 + tabs.length) % tabs.length, true); e.preventDefault(); }
      });
    });
    panes.forEach(function (p) {
      p.addEventListener('click', function () {
        var im = $('img', p);
        if (!lb || typeof lb.showModal !== 'function') { window.open(im.src, '_blank'); return; }
        lbImg.src = im.src; lbImg.alt = im.alt; lb.showModal();
      });
    });
  });
  if (lb) {
    $('[data-lightbox-close]').addEventListener('click', function () { lb.close(); });
    lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });
  }

  /* ---------------- proceso: línea que avanza ---------------- */
  var stepsEl = $('[data-steps]');
  function steps() {
    if (!stepsEl) return;
    var r = stepsEl.getBoundingClientRect(), vh = window.innerHeight;
    stepsEl.style.setProperty('--p', clamp((vh * 0.9 - r.top) / (vh * 0.6), 0, 1).toFixed(3));
  }
  onScroll();
})();
