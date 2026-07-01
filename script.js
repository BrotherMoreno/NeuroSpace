/* ════════════════════════════════════════
   NEUROSPACE · script
   ════════════════════════════════════════ */
(function () {
  'use strict';

  /* ── almacenamiento seguro (localStorage con respaldo en memoria) ── */
  const mem = {};
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return k in mem ? mem[k] : null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { mem[k] = v; } },
    remove(k) { try { localStorage.removeItem(k); } catch (e) { delete mem[k]; } }
  };

  const $ = (s, ctx) => (ctx || document).querySelector(s);
  const $$ = (s, ctx) => Array.from((ctx || document).querySelectorAll(s));

  /* ════════ NAV: sombra al hacer scroll ════════ */
  const nav = $('#nav');
  const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 10);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ════════ MENÚ MÓVIL ════════ */
  const navToggle = $('#navToggle');
  const mobileMenu = $('#mobileMenu');
  const setMenu = (open) => {
    navToggle.classList.toggle('open', open);
    mobileMenu.classList.toggle('open', open);
    navToggle.setAttribute('aria-expanded', String(open));
  };
  navToggle.addEventListener('click', () => setMenu(!mobileMenu.classList.contains('open')));

  /* ════════ SCROLL SUAVE ════════ */
  function scrollToTarget(sel) {
    const el = $(sel);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-scroll], [data-scroll-to]');
    if (!a) return;
    const target = a.getAttribute('href') || a.dataset.scrollTo;
    if (target && target.startsWith('#')) {
      e.preventDefault();
      setMenu(false);
      scrollToTarget(target);
    }
  });

  /* ════════ SECCIÓN ACTIVA (puntos + nav) ════════ */
  const sections = $$('.section');
  const navLinks = $$('.nav-links a');

  function setActive(id) {
    navLinks.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + id));
  }

  const spy = new IntersectionObserver((entries) => {
    entries.forEach(en => { if (en.isIntersecting) setActive(en.target.id); });
  }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
  sections.forEach(s => spy.observe(s));

  /* ════════ ANIMACIONES DE APARICIÓN ════════ */
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const ro = new IntersectionObserver((entries, obs) => {
      entries.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add('is-visible'); obs.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    reveals.forEach(r => ro.observe(r));
  } else {
    reveals.forEach(r => r.classList.add('is-visible'));
  }

  /* ════════ TOAST ════════ */
  const toast = $('#toast');
  const toastMsg = $('#toastMsg');
  let toastTimer;
  function showToast(msg, icon) {
    toastMsg.textContent = msg;
    $('.toast-icon', toast).textContent = icon || '✓';
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
  }

  /* ════════════════════════════════════════
     LOGIN / REGISTRO
     ════════════════════════════════════════ */
  const overlay = $('#authOverlay');
  const modal = $('.auth-modal', overlay);
  const form = $('#authForm');
  const tabs = $('.auth-tabs');
  const tabBtns = $$('.auth-tab');
  const titleEl = $('#authTitle');
  const subEl = $('#authSubtitle');
  const submitBtn = $('#authSubmit');
  let mode = 'login';
  let lastFocused = null;

  const COPY = {
    login:  { title: 'Bienvenido de vuelta', sub: 'Inicia sesión para continuar con tu enfoque.', btn: 'Iniciar sesión' },
    signup: { title: 'Crea tu cuenta',        sub: 'Empieza gratis y adapta tu entorno digital.',  btn: 'Crear cuenta' }
  };

  function setMode(m) {
    mode = m;
    tabs.classList.toggle('signup', m === 'signup');
    form.classList.toggle('signup', m === 'signup');
    tabBtns.forEach(b => b.classList.toggle('active', b.dataset.tab === m));
    titleEl.textContent = COPY[m].title;
    subEl.textContent = COPY[m].sub;
    submitBtn.textContent = COPY[m].btn;
    clearErrors();
  }

  function openModal(m) {
    lastFocused = document.activeElement;
    setMode(m || 'login');
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setMenu(false);
    setTimeout(() => { const f = $('input', form); if (f) f.focus(); }, 120);
  }
  function closeModal() {
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocused) lastFocused.focus();
  }

  // abrir/cerrar (delegación para que siga funcionando tras cambiar el nav)
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-auth]');
    if (t) { e.preventDefault(); openModal(t.dataset.auth); return; }
    if (e.target.closest('[data-logout]')) { e.preventDefault(); logout(); }
  });
  $('#authClose').addEventListener('click', closeModal);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && overlay.classList.contains('open')) closeModal(); });

  // cambio de pestaña
  tabBtns.forEach(b => b.addEventListener('click', () => setMode(b.dataset.tab)));

  // mostrar/ocultar contraseña
  const passToggle = $('.auth-pass-toggle', form);
  if (passToggle) passToggle.addEventListener('click', () => {
    const inp = $('input[name="password"]', form);
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    passToggle.textContent = show ? '🙈' : '👁';
  });

  /* ── validación ── */
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  function fieldError(input, msg) {
    const wrap = input.closest('.auth-field');
    const err = $('.auth-error', wrap);
    input.classList.add('invalid');
    err.textContent = msg; err.classList.add('show');
  }
  function clearErrors() {
    $$('.auth-error', form).forEach(e => { e.textContent = ''; e.classList.remove('show'); });
    $$('input', form).forEach(i => i.classList.remove('invalid'));
  }
  form.addEventListener('input', (e) => {
    if (e.target.classList.contains('invalid')) {
      e.target.classList.remove('invalid');
      const err = $('.auth-error', e.target.closest('.auth-field'));
      if (err) err.classList.remove('show');
    }
  });

  function validate() {
    clearErrors();
    let ok = true;
    const name = $('input[name="name"]', form);
    const email = $('input[name="email"]', form);
    const pass = $('input[name="password"]', form);
    const confirm = $('input[name="confirm"]', form);

    if (mode === 'signup' && !name.value.trim()) { fieldError(name, 'Ingresa tu nombre.'); ok = false; }
    if (!EMAIL_RE.test(email.value.trim())) { fieldError(email, 'Correo no válido.'); ok = false; }
    if (pass.value.length < 6) { fieldError(pass, 'Mínimo 6 caracteres.'); ok = false; }
    if (mode === 'signup' && confirm.value !== pass.value) { fieldError(confirm, 'Las contraseñas no coinciden.'); ok = false; }
    return ok;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validate()) return;

    const email = $('input[name="email"]', form).value.trim();
    const nameInput = $('input[name="name"]', form).value.trim();
    // nombre a mostrar: el del registro, o la parte antes del @ en login
    const display = nameInput || email.split('@')[0];

    // Prototipo académico: no hay backend, se simula la sesión (no se guardan contraseñas)
    const user = { name: display, email };
    store.set('neurospace_user', JSON.stringify(user));

    closeModal();
    form.reset();
    applyAuthState();
    showToast(mode === 'signup' ? `¡Cuenta creada, ${display}!` : `¡Hola de nuevo, ${display}!`, '👋');
  });

  /* ── estado de sesión en el nav ── */
  function getUser() {
    try { return JSON.parse(store.get('neurospace_user')); } catch (e) { return null; }
  }
  function logout() {
    store.remove('neurospace_user');
    applyAuthState();
    showToast('Sesión cerrada.', '👋');
  }
  function userMarkup(u) {
    const initial = (u.name || 'U').charAt(0).toUpperCase();
    return `<div class="nav-user">
        <span class="nav-avatar">${initial}</span>
        <span class="nav-username">${u.name}</span>
        <button class="btn-ghost" data-logout>Salir</button>
      </div>`;
  }
  function applyAuthState() {
    const u = getUser();
    const desktop = $('.nav-actions');
    const mobileActions = $('.mobile-menu-actions');
    if (u) {
      desktop.innerHTML = userMarkup(u);
      mobileActions.innerHTML = `<button class="btn-ghost" data-logout style="flex:1">Cerrar sesión (${u.name})</button>`;
    } else {
      desktop.innerHTML =
        `<button class="btn-primary" data-auth="signup">Comenzar</button>
         <button class="btn-ghost" data-auth="login">Iniciar sesión</button>`;
      mobileActions.innerHTML =
        `<button class="btn-ghost" data-auth="login">Iniciar sesión</button>
         <button class="btn-primary" data-auth="signup">Comenzar</button>`;
    }
  }
  applyAuthState();

  /* ════════ FORMULARIO DE CONTACTO ════════ */
  const contact = $('#contactForm');
  if (contact) contact.addEventListener('submit', (e) => {
    e.preventDefault();
    const fields = $$('.form-field[required]', contact);
    let ok = true;
    fields.forEach(f => {
      const empty = !f.value.trim();
      f.style.borderColor = empty ? '#ef4444' : '';
      if (empty) ok = false;
    });
    if (!ok) { showToast('Completa los campos obligatorios.', '⚠'); return; }
    contact.reset();
    showToast('¡Mensaje enviado! Te responderemos pronto.', '✓');
  });
})();