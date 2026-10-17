// ---------- reveal al scrollear ----------
const io = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target;
    const delay = parseInt(el.dataset.delay || '0', 10);
    setTimeout(() => {
      el.classList.add('in');
      // cuando termina la entrada, el tilt pasa a responder rápido
      setTimeout(() => el.classList.add('settled'), 950);
    }, delay);
    io.unobserve(el);
  });
}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
document.querySelectorAll('.reveal, .card3d').forEach(el => io.observe(el));

// ---------- tilt 3D siguiendo el mouse (solo con mouse, no en touch) ----------
const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (canHover && !reduce) {
  document.querySelectorAll('.tilt, .term').forEach(el => {
    el.addEventListener('mousemove', (ev) => {
      if (el.classList.contains('card3d') && !el.classList.contains('settled')) return;
      const r = el.getBoundingClientRect();
      const x = (ev.clientX - r.left) / r.width;
      const y = (ev.clientY - r.top) / r.height;
      const max = el.classList.contains('term') ? 7 : 9;
      el.style.setProperty('--ry', ((x - 0.5) * max * 2).toFixed(2) + 'deg');
      el.style.setProperty('--rx', ((0.5 - y) * max * 2).toFixed(2) + 'deg');
      el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      if (el.classList.contains('term')) {
        el.style.transform = `perspective(900px) rotateX(${el.style.getPropertyValue('--rx')}) rotateY(${el.style.getPropertyValue('--ry')})`;
      }
    });
    el.addEventListener('mouseleave', () => {
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
      if (el.classList.contains('term')) el.style.transform = '';
    });
  });
}

// ---------- parallax suave del fondo ----------
if (!reduce) {
  const glows = document.querySelectorAll('.bg-glow');
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      glows.forEach((g, i) => { g.style.transform = `translateY(${y * (i ? -0.08 : 0.12)}px)`; });
      ticking = false;
    });
  }, { passive: true });
}
