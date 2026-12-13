/* K/DA · interacciones. Sin librerías externas. */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const puntero = matchMedia('(pointer: fine)').matches;

  // --- utilidades -----------------------------------------------------------
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const color = (c) => (/^#[0-9a-f]{6}$/i.test(c) ? c : '#ff4fa3');
  const urlSegura = (u) => (/^(https?:\/\/|\/)/i.test(u) ? u : '#');
  const almacen = {
    leer(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    guardar(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } },
  };
  const leerJSON = (id) => {
    const el = document.getElementById(id);
    if (!el) return [];
    try { return JSON.parse(el.textContent); } catch (e) { return []; }
  };
  const raf = (fn) => { let esperando = false; return (...a) => { if (esperando) return; esperando = true; requestAnimationFrame(() => { esperando = false; fn(...a); }); }; };

  const personajes = leerJSON('datos-personajes');
  const canciones = leerJSON('datos-canciones');

  // --- color de acento --------------------------------------------------------
  let acento = '#ff4fa3';
  function fijarAcento(hex, guardar) {
    acento = color(hex);
    document.documentElement.style.setProperty('--accent', acento);
    if (guardar) almacen.guardar('kda-acento', acento);
  }
  const acentoGuardado = almacen.leer('kda-acento');
  if (acentoGuardado) fijarAcento(acentoGuardado);

  // --- aviso (toast) ----------------------------------------------------------
  let temporizadorAviso;
  function aviso(texto) {
    let el = $('.aviso');
    if (!el) { el = document.createElement('div'); el.className = 'aviso'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = texto;
    requestAnimationFrame(() => el.classList.add('visible'));
    clearTimeout(temporizadorAviso);
    temporizadorAviso = setTimeout(() => el.classList.remove('visible'), 2400);
  }

  // --- barra de progreso y menú ----------------------------------------------
  const progreso = $('#progreso');
  const alScroll = raf(() => {
    const max = document.documentElement.scrollHeight - innerHeight;
    if (progreso) progreso.style.setProperty('--p', max > 0 ? Math.min(scrollY / max, 1) : 0);
    lineaTiempo();
  });
  addEventListener('scroll', alScroll, { passive: true });

  const burger = $('#burger');
  const menu = $('#menu');
  if (burger && menu) {
    burger.addEventListener('click', () => {
      const abierto = menu.classList.toggle('abierto');
      burger.setAttribute('aria-expanded', abierto);
      burger.setAttribute('aria-label', abierto ? 'Cerrar menú' : 'Abrir menú');
    });
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) { menu.classList.remove('abierto'); burger.setAttribute('aria-expanded', 'false'); } });
  }

  // --- aparición al hacer scroll ---------------------------------------------
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    const obs = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach((el) => obs.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('visible'));
  }

  // --- contadores -------------------------------------------------------------
  $$('[data-contar]').forEach((el) => {
    const meta = parseInt(el.dataset.contar, 10) || 0;
    if (reduce) { el.textContent = meta; return; }
    el.textContent = '0';
    const iniciar = () => {
      const t0 = performance.now();
      const paso = (t) => {
        const k = Math.min((t - t0) / 1400, 1);
        el.textContent = Math.round(meta * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    };
    if ('IntersectionObserver' in window) {
      const o = new IntersectionObserver((es) => { if (es[0].isIntersecting) { iniciar(); o.disconnect(); } }, { threshold: 0.6 });
      o.observe(el);
    } else iniciar();
  });

  // --- texto que se escribe solo ---------------------------------------------
  $$('[data-frases]').forEach((el) => {
    const frases = el.dataset.frases.split('|').filter(Boolean);
    if (!frases.length) return;
    if (reduce) { el.textContent = frases[0]; return; }
    let f = 0, i = 0, borrando = false;
    const paso = () => {
      const frase = frases[f];
      i += borrando ? -1 : 1;
      el.textContent = frase.slice(0, i);
      let espera = borrando ? 35 : 80;
      if (!borrando && i === frase.length) { borrando = true; espera = 1400; }
      else if (borrando && i === 0) { borrando = false; f = (f + 1) % frases.length; espera = 350; }
      setTimeout(paso, espera);
    };
    paso();
  });

  // --- brillo que sigue al cursor + inclinación 3D ---------------------------
  const luz = $('#luz');
  if (luz && puntero && !reduce) {
    const mover = raf((x, y) => { luz.style.transform = `translate3d(${x - 260}px, ${y - 260}px, 0)`; });
    addEventListener('pointermove', (e) => { luz.classList.add('activa'); mover(e.clientX, e.clientY); }, { passive: true });
    document.addEventListener('pointerleave', () => luz.classList.remove('activa'));
  }
  if (puntero && !reduce) {
    document.addEventListener('pointermove', (e) => {
      const el = e.target.closest && e.target.closest('[data-tilt]');
      if (!el) return;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      el.style.setProperty('--ry', `${(x - 0.5) * 14}deg`);
      el.style.setProperty('--rx', `${(0.5 - y) * 14}deg`);
      el.style.setProperty('--mx', `${x * 100}%`);
      el.style.setProperty('--my', `${y * 100}%`);
    }, { passive: true });
    document.addEventListener('pointerout', (e) => {
      const el = e.target.closest && e.target.closest('[data-tilt]');
      if (el && !el.contains(e.relatedTarget)) { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); }
    });
  }

  // --- fondo de estrellas en canvas ------------------------------------------
  (function fondo() {
    const cv = $('#fondo');
    if (!cv || !cv.getContext) return;
    const ctx = cv.getContext('2d');
    let w = 0, h = 0, dpr = 1, particulas = [];
    const raton = { x: -9999, y: -9999 };

    function crear() {
      const n = Math.min(80, Math.floor((innerWidth * innerHeight) / 20000));
      particulas = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        r: (Math.random() * 1.6 + 0.6) * dpr,
        vy: -(Math.random() * 0.25 + 0.05) * dpr, vx: (Math.random() - 0.5) * 0.12 * dpr,
        t: Math.random() * 6.28, estrella: Math.random() < 0.28, dorada: Math.random() < 0.15,
      }));
    }
    function ajustar() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = cv.width = Math.floor(innerWidth * dpr);
      h = cv.height = Math.floor(innerHeight * dpr);
      crear();
      if (reduce) dibujar();
    }
    function estrella(x, y, r) {
      const s = r * 3.4;
      ctx.beginPath();
      ctx.moveTo(x, y - s); ctx.quadraticCurveTo(x, y, x + s, y);
      ctx.quadraticCurveTo(x, y, x, y + s); ctx.quadraticCurveTo(x, y, x - s, y);
      ctx.quadraticCurveTo(x, y, x, y - s); ctx.fill();
    }
    function dibujar() {
      ctx.clearRect(0, 0, w, h);
      for (const p of particulas) {
        p.t += 0.02;
        if (!reduce) {
          const dx = p.x - raton.x * dpr, dy = p.y - raton.y * dpr, d2 = dx * dx + dy * dy, rad = 140 * dpr;
          if (d2 < rad * rad) { const d = Math.sqrt(d2) || 1, f = (1 - d / rad) * 1.6; p.x += (dx / d) * f; p.y += (dy / d) * f; }
          p.x += p.vx; p.y += p.vy;
          if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
          if (p.x < -10) p.x = w + 10; else if (p.x > w + 10) p.x = -10;
        }
        ctx.globalAlpha = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(p.t));
        ctx.fillStyle = p.dorada ? '#f5c76b' : (p.estrella ? '#ffffff' : acento);
        if (p.estrella) estrella(p.x, p.y, p.r);
        else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
    }
    function bucle() { if (!document.hidden) dibujar(); requestAnimationFrame(bucle); }
    addEventListener('resize', raf(ajustar));
    addEventListener('pointermove', (e) => { raton.x = e.clientX; raton.y = e.clientY; }, { passive: true });
    ajustar();
    if (!reduce) bucle();
  })();

  // --- modales ----------------------------------------------------------------
  const modal = $('#modal');
  const caja = $('#modal-caja');
  const cuerpo = $('#modal-contenido');
  let foco = null;

  function abrir(html, c) {
    if (!modal) return;
    foco = document.activeElement;
    cuerpo.innerHTML = html;
    caja.style.setProperty('--c', color(c));
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    caja.scrollTop = 0;
    $('.modal-x', modal).focus();
  }
  function cerrar() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    cuerpo.innerHTML = '';
    document.body.style.overflow = '';
    if (foco && foco.focus) foco.focus();
  }
  if (modal) {
    modal.addEventListener('click', (e) => { if (e.target.closest('[data-cerrar]')) cerrar(); });
    document.addEventListener('keydown', (e) => {
      if (modal.hidden) return;
      if (e.key === 'Escape') cerrar();
      if (e.key === 'Tab') { // mantiene el foco dentro del modal
        const f = $$('a[href], button, iframe', caja).filter((x) => !x.disabled);
        if (!f.length) return;
        const primero = f[0], ultimo = f[f.length - 1];
        if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
        else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
      }
    });
  }

  function htmlPersonaje(p) {
    const voces = p.voces.map((v) => `
      <li><a href="${esc(urlSegura(v.url))}">${esc(v.nombre)}</a>
      <span>${esc([v.grupo, v.periodo].filter(Boolean).join(' · '))}</span></li>`).join('');
    const temas = p.canciones.map((c) => `<span class="etiqueta">${esc(c.titulo)} <em>${esc(c.anio)}</em></span>`).join('');
    return `
      <div class="modal-cab"><span class="modal-letra">${esc(p.nombre.charAt(0))}</span>
        <div><small>${esc(p.rol)}</small><h3 id="modal-titulo">${esc(p.nombre)}</h3></div></div>
      <p class="modal-desc">${esc(p.descripcion)}</p>
      ${voces ? `<h4>Voces</h4><ul class="voces">${voces}</ul>` : ''}
      ${temas ? `<h4>Canciones</h4><div>${temas}</div>` : ''}`;
  }

  function htmlCancion(c) {
    const artistas = c.artistas.map((a) => `<li><a href="${esc(urlSegura(a.url))}">${esc(a.nombre)}</a></li>`).join('');
    const pjs = c.personajes.map((p) => `<span class="punto" style="--c:${color(p.color)}">${esc(p.nombre)}</span>`).join('');
    const id = /^[\w-]{6,20}$/.test(c.youtube) ? c.youtube : '';
    const video = id
      ? `<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${esc(c.titulo)}" allow="encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen loading="lazy"></iframe></div>` : '';
    return `
      <div class="modal-cab"><div><small>${esc(c.anio)}${c.album ? ' · ' + esc(c.album) : ' · Sencillo'}</small>
        <h3 id="modal-titulo">${esc(c.titulo)}</h3></div></div>
      <p class="modal-desc">${esc(c.descripcion)}</p>
      ${pjs ? `<div class="puntos" style="margin-top:14px">${pjs}</div>` : ''}
      ${video}
      ${artistas ? `<h4>Voces y colaboradoras</h4><ul class="voces">${artistas}</ul>` : ''}
      <div class="acciones"><a class="btn btn-primario btn-chico" href="${esc(urlSegura(c.enlace))}" target="_blank" rel="noopener">▶ ${c.tiene_video ? 'Ver video' : 'Buscar en YouTube'}</a></div>`;
  }

  document.addEventListener('click', (e) => {
    const bp = e.target.closest('[data-personaje]');
    if (bp) {
      const p = personajes.find((x) => String(x.id) === bp.dataset.personaje);
      if (p) abrir(htmlPersonaje(p), p.color);
      return;
    }
    const bc = e.target.closest('[data-cancion]');
    if (bc) {
      const c = canciones.find((x) => String(x.id) === bc.dataset.cancion);
      if (c) abrir(htmlCancion(c), (c.personajes[0] || {}).color);
    }
  });

  // --- inicio: selector de integrantes ---------------------------------------
  (function selector() {
    const escena = $('#escena');
    if (!escena) return;
    const orbes = $$('.orbe', escena);
    const escenario = $('.escenario', escena), foto = $('#esc-img');
    const letra = $('#esc-letra'), rol = $('#esc-rol'), nombre = $('#esc-nombre'), voz = $('#esc-voz'), mas = $('#esc-mas');
    let actual = -1, auto = null;
    const integrantes = orbes.map((o) => personajes.find((p) => String(p.id) === o.dataset.id)).filter(Boolean);
    if (!integrantes.length) return;

    function elegir(i, usuario) {
      const p = integrantes[i];
      if (!p || i === actual) return;
      actual = i;
      orbes.forEach((o, k) => o.setAttribute('aria-pressed', k === i));
      letra.textContent = p.nombre.charAt(0);
      if (foto) {
        if (p.imagen) { foto.src = p.imagen; foto.alt = p.nombre; foto.classList.add('visible'); escenario.classList.add('con-foto'); }
        else { foto.classList.remove('visible'); escenario.classList.remove('con-foto'); }
      }
      letra.classList.remove('cambia'); void letra.offsetWidth; letra.classList.add('cambia');
      rol.textContent = p.rol;
      nombre.textContent = p.nombre;
      voz.textContent = p.voces.length ? 'Voz: ' + p.voces.map((v) => v.nombre).join(' → ') : '';
      mas.dataset.personaje = p.id;
      fijarAcento(p.color, usuario);
    }
    orbes.forEach((o, i) => {
      o.addEventListener('click', () => { detener(); elegir(i, true); });
      o.addEventListener('mouseenter', () => { if (puntero) { detener(); elegir(i, true); } });
    });
    function detener() { if (auto) { clearInterval(auto); auto = null; } }

    const guardado = integrantes.findIndex((p) => p.color.toLowerCase() === (acentoGuardado || '').toLowerCase());
    elegir(guardado >= 0 ? guardado : 0, false);
    if (!reduce) auto = setInterval(() => elegir((actual + 1) % integrantes.length, false), 5000);
  })();

  // --- personajes: voz según la etapa ----------------------------------------
  (function etapas() {
    const chips = $$('[data-era]');
    if (!chips.length) return;
    chips.forEach((chip) => chip.addEventListener('click', () => {
      chips.forEach((c) => c.setAttribute('aria-pressed', c === chip));
      const era = chip.dataset.era;
      $$('[data-voz]').forEach((el) => {
        const p = personajes.find((x) => String(x.id) === el.dataset.voz);
        if (!p) return;
        const lista = era === 'todas' ? p.voces : p.voces.filter((v) => v.anios.includes(parseInt(era, 10)));
        el.textContent = lista.length ? lista.map((v) => v.nombre).join(' · ') : 'Sin canciones en esta etapa';
      });
    }));
  })();

  // --- filtros (canciones y artistas) ----------------------------------------
  function filtro(contenedor, items, campos) {
    const estado = {};
    const cuenta = $('#cuenta');
    const vacio = $('#vacio');
    const buscador = $('#buscar');
    const quitar = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

    function aplicar() {
      let n = 0;
      items.forEach((el) => {
        const ok = campos.every((c) => {
          const v = estado[c.clave];
          if (!v || v === 'todas') return true;
          return c.tipo === 'lista' ? (el.dataset[c.dato] || '').split(' ').includes(v) : el.dataset[c.dato] === v;
        }) && (!estado.q || quitar(el.dataset.q || '').includes(estado.q));
        el.classList.toggle('oculto', !ok);
        if (ok) { n++; el.classList.add('visible'); }
      });
      if (cuenta) cuenta.textContent = n === 1 ? '1 resultado' : `${n} resultados`;
      if (vacio) vacio.classList.toggle('oculto', n > 0);
    }
    $$('[data-filtro]').forEach((chip) => chip.addEventListener('click', () => {
      const clave = chip.dataset.filtro;
      $$(`[data-filtro="${clave}"]`).forEach((c) => c.setAttribute('aria-pressed', c === chip));
      estado[clave] = chip.dataset.valor;
      aplicar();
    }));
    if (buscador) buscador.addEventListener('input', () => { estado.q = quitar(buscador.value.trim()); aplicar(); });
    aplicar();
  }
  const itemsCanciones = $$('.canciones .item');
  if (itemsCanciones.length) filtro($('.canciones'), itemsCanciones, [{ clave: 'anio', dato: 'anio' }, { clave: 'pj', dato: 'pj', tipo: 'lista' }]);
  const itemsArtistas = $$('.artistas .item');
  if (itemsArtistas.length) filtro($('.artistas'), itemsArtistas, [{ clave: 'pais', dato: 'pais' }]);

  // --- historia: línea de tiempo ---------------------------------------------
  const linea = $('.linea');
  const hitos = $$('.hito');
  function lineaTiempo() {
    if (!linea) return;
    const r = linea.getBoundingClientRect();
    const centro = innerHeight * 0.55;
    const pct = Math.max(0, Math.min(1, (centro - r.top) / r.height));
    linea.style.setProperty('--alto', `${pct * 100}%`);
    hitos.forEach((h) => h.classList.toggle('activo', h.getBoundingClientRect().top < centro));
  }
  hitos.forEach((h) => {
    const t = $('.hito-tarjeta', h);
    if (t) t.addEventListener('click', () => { const abierto = h.classList.toggle('abierto'); t.setAttribute('aria-expanded', abierto); });
  });
  $$('[data-anio-hito]').forEach((chip) => chip.addEventListener('click', () => {
    $$('[data-anio-hito]').forEach((c) => c.setAttribute('aria-pressed', c === chip));
    const objetivo = hitos.find((h) => h.dataset.anio === chip.dataset.anioHito);
    if (!objetivo) return;
    objetivo.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    objetivo.classList.add('resalta');
    setTimeout(() => objetivo.classList.remove('resalta'), 1800);
  }));
  lineaTiempo();

  // --- quiz -------------------------------------------------------------------
  (function quiz() {
    const raiz = $('#quiz');
    if (!raiz || personajes.length < 2) return;
    const PREGUNTAS = [
      { t: '¿Cuál es tu plan perfecto para un sábado?', o: [
        'Organizar la salida y animar a todos a venir.',
        'Ir a un concierto y cantar (o rapear) toda la noche.',
        'Una fiesta exclusiva, con el outfit perfecto.',
        'Una clase de baile para aprender coreografías nuevas.'] },
      { t: '¿Qué dirían tus amigos de ti?', o: [
        'Que eres quien mantiene unido al grupo.',
        'Que nunca sigues las reglas.',
        'Que tienes un aura misteriosa.',
        'Que siempre estás practicando algo.'] },
      { t: 'Elige tu estilo para salir:', o: [
        'Elegante y brillante, pero cercano.',
        'Ropa urbana, cómoda y con mucha actitud.',
        'Oscuro, sofisticado y llamativo.',
        'Moderno, deportivo y con detalles de neón.'] },
      { t: 'En un proyecto en equipo, tú eres…', o: [
        'La que coordina y da la cara por el grupo.',
        'La más directa: dices lo que nadie se atreve.',
        'La que roba todas las miradas en la presentación.',
        'La que perfecciona cada detalle hasta que sale perfecto.'] },
      { t: '¿Qué canción describe tu día ideal?', o: [
        'Un himno pop que todos corean.',
        'Un rap con ritmo y mucha energía.',
        'Algo oscuro y seductor.',
        'Un ritmo urbano para bailar sin parar.'] },
      { t: 'Tu superpoder sería…', o: [
        'El encanto: todos quieren ayudarte.',
        'La valentía: nada te detiene.',
        'El magnetismo: nadie puede ignorarte.',
        'La disciplina: lo que practicas, lo dominas.'] },
    ];
    const total = PREGUNTAS.length;
    let paso = 0, puntos = [], ultima = 0;

    function pregunta() {
      const q = PREGUNTAS[paso];
      raiz.innerHTML = `
        <div class="quiz-paso-anim">
          <div class="quiz-barra" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${paso}"><i style="--w:${(paso / total) * 100}%"></i></div>
          <p class="quiz-paso">Pregunta ${paso + 1} de ${total}</p>
          <h2>${esc(q.t)}</h2>
          ${q.o.map((txt, i) => `<button type="button" class="opcion" data-i="${i}">${esc(txt)}</button>`).join('')}
        </div>`;
      const barra = $('.quiz-barra i', raiz);
      requestAnimationFrame(() => { barra.style.setProperty('--w', `${((paso + 0.001) / total) * 100}%`); });
    }

    function resultado() {
      const max = Math.max(...puntos);
      let ganadores = puntos.map((p, i) => (p === max ? i : -1)).filter((i) => i >= 0);
      const g = ganadores.includes(ultima) ? ultima : ganadores[0];
      const p = personajes[g];
      const afinidad = personajes.slice(0, 4).map((x, i) => {
        const pct = Math.round((puntos[i] / total) * 100);
        return `<div style="--c:${color(x.color)}"><span>${esc(x.nombre)}</span><span class="pista"><i data-w="${pct}"></i></span><span>${pct}%</span></div>`;
      }).join('');
      fijarAcento(p.color, true);
      raiz.innerHTML = `
        <div class="resultado quiz-paso-anim" style="--c:${color(p.color)}">
          <p class="quiz-paso">Tu resultado</p>
          <div class="gran-letra">${esc(p.nombre.charAt(0))}</div>
          <h2>Eres ${esc(p.nombre)}</h2>
          <p class="rol">${esc(p.rol)}</p>
          <p class="desc">${esc(p.descripcion)}</p>
          <div class="afinidad">${afinidad}</div>
          <div class="acciones" style="justify-content:center">
            <button type="button" class="btn btn-primario" id="copiar">Copiar resultado</button>
            <button type="button" class="btn btn-fantasma" data-personaje="${p.id}">Conocer a ${esc(p.nombre)}</button>
            <button type="button" class="btn btn-fantasma" id="repetir">Repetir quiz</button>
          </div>
        </div>`;
      requestAnimationFrame(() => requestAnimationFrame(() => $$('.pista i', raiz).forEach((i) => { i.style.width = i.dataset.w + '%'; })));
      $('#repetir').addEventListener('click', empezar);
      $('#copiar').addEventListener('click', () => {
        const texto = `Soy ${p.nombre} de K/DA ✨ (${p.rol}). ¿Y tú? ${location.href}`;
        const ok = () => aviso('¡Resultado copiado!');
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texto).then(ok, () => aviso(texto));
        else aviso(texto);
      });
    }

    function empezar() { paso = 0; puntos = personajes.slice(0, 4).map(() => 0); ultima = 0; pregunta(); }

    raiz.addEventListener('click', (e) => {
      const b = e.target.closest('.opcion');
      if (!b) return;
      const i = parseInt(b.dataset.i, 10);
      if (i >= puntos.length) return;
      puntos[i] += 1; ultima = i;
      paso += 1;
      if (paso < total) pregunta(); else resultado();
      raiz.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
    });
    empezar();
  })();

  alScroll();
})();