/* Entresòl · concepto. Tu cita (función), plano que se recorre (protagonista), horario de hoy. */
(() => {
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!quieto) document.documentElement.classList.add('mueve');

  /* ---------- Tu cita ---------- */
  const elegidos = new Map();
  let ver = () => {};
  const tarjeta = $('.tarjeta'), lista = $('.tarjeta__lista'), total = $('.tarjeta__total'), suma = $('.tarjeta__suma');
  const wa = $('.btn--wa'), sello = $('.sello'), flotaN = $('.flota__n');
  const durac = m => (m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '') : m + ' min');

  function mensaje() {
    const f = $('input[name=franja]:checked').value, s = $('input[name=semana]:checked').value;
    if (!elegidos.size) return 'Hola, quería pedir cita en Entresòl. Me iría mejor ' + f + ', ' + s + '.';
    let min = 0, eur = 0;
    const filas = [...elegidos].map(([n, d]) => { min += d.min; eur += d.eur; return '· ' + n + ' (' + d.min + ' min, ' + d.eur + ' €)'; });
    return 'Hola, quería pedir cita en Entresòl para:\n' + filas.join('\n') + '\nTotal aprox.: ' + durac(min) + ' · ' + eur + ' €\nMe iría mejor ' + f + ', ' + s + '. Gracias.';
  }

  function pinta(nuevo) {
    lista.textContent = '';
    let min = 0, eur = 0;
    for (const [n, d] of elegidos) {
      min += d.min; eur += d.eur;
      const li = document.createElement('li');
      li.innerHTML = '<span></span><span class="m"></span><span class="e"></span><button class="quitar" type="button">×</button>';
      li.children[0].textContent = n; li.children[1].textContent = d.min + ' min'; li.children[2].textContent = d.eur + ' €';
      li.children[3].setAttribute('aria-label', 'Quitar ' + n);
      li.children[3].onclick = () => alterna(n);
      if (n !== nuevo) li.style.animation = 'none';
      lista.append(li);
    }
    const n = elegidos.size;
    tarjeta.classList.toggle('llena', n > 0);
    total.hidden = !n;
    actual = { min, eur };
    if (tarjetaVer || quieto) cuenta(); else if (nuevo) nuevas = true;
    wa.href = 'https://wa.me/?text=' + encodeURIComponent(mensaje());
    ver();
    const b = nuevo && !quieto && flota.classList.contains('ver') && $$('.t').find(x => x.dataset.n === nuevo);
    if (b && flotaVal) vuela(b).then(rueda); // el precio aterriza en la casilla del número
    else if (b) { flotaN.hidden = false; flotaN.style.visibility = 'hidden'; vuela(b).then(() => { flotaN.style.visibility = ''; rueda(); }); } // primero: casilla invisible hasta que llega
    else rueda();
    $('.flota__t').textContent = n ? 'Tu cita' : 'Pedir cita';
    $('.flota').setAttribute('aria-label', n ? 'Tu cita: ' + n + (n === 1 ? ' tratamiento' : ' tratamientos') : 'Pedir cita');
  }

  /* e) La suma cuenta desde lo último que se vio (con rAF), solo cuando la tarjeta está a la vista */
  let visto = { min: 0, eur: 0 }, actual = visto, nuevas = false, tarjetaVer = false, cuentaId = 0;
  const sumaSr = $('.tarjeta__suma-sr');
  const pon = (m, e, fin) => { suma.textContent = durac(m) + ' · ' + e + ' €'; if (fin) sumaSr.textContent = suma.textContent; };
  function cuenta() {
    cancelAnimationFrame(cuentaId);
    const a = visto, z = actual, t0 = performance.now();
    visto = z;
    if (quieto || (a.min === z.min && a.eur === z.eur)) return pon(z.min, z.eur, 1);
    const paso = t => {
      const k = Math.min(1, (t - t0) / 700), e = 1 - Math.pow(1 - k, 4);
      pon(Math.round(a.min + (z.min - a.min) * e), Math.round(a.eur + (z.eur - a.eur) * e), k === 1);
      if (k < 1) cuentaId = requestAnimationFrame(paso);
    };
    cuentaId = requestAnimationFrame(paso);
  }
  /* e) El sello cae cuando la tarjeta entra en pantalla con cosas nuevas (no al tocar) */
  new IntersectionObserver(([e]) => {
    tarjetaVer = e.isIntersecting;
    if (!tarjetaVer) return;
    cuenta();
    if (nuevas && elegidos.size) { sello.classList.remove('cae'); void sello.offsetWidth; sello.classList.add('cae'); }
    nuevas = false;
  }, { threshold: .45 }).observe(tarjeta);

  /* e) El número del botón fijo rueda: el viejo sube y el nuevo entra por abajo */
  let flotaVal = 0;
  function rueda() {
    const n = elegidos.size, viejo = flotaN.lastElementChild;
    flotaN.hidden = !n;
    if (n === flotaVal && viejo) return;
    const nuevo = document.createElement('i');
    nuevo.textContent = n || ''; // con 0 la casilla queda vacía, esperando al primer precio
    flotaN.style.setProperty('--dir', n > flotaVal ? 1 : -1);
    flotaVal = n;
    if (quieto || !viejo) { flotaN.replaceChildren(nuevo); return; }
    viejo.className = 'sale'; viejo.onanimationend = () => viejo.remove();
    nuevo.className = 'entra'; flotaN.append(nuevo);
  }

  /* e) FLIP: el precio tocado vuela en arco hasta el número del botón fijo */
  function vuela(b) {
    const de = b.querySelector('.t__e'), r = de.getBoundingClientRect(), f = flotaN.getBoundingClientRect();
    const m42 = new DOMMatrix(getComputedStyle(flota).transform).m42; // el botón aún está subiendo: su sitio final es sin ese desplazamiento
    const dx = f.right - r.right, dy = f.top - m42 + f.height / 2 - (r.top + r.height / 2);
    const c = de.cloneNode(true), cs = getComputedStyle(de);
    c.className = 'vuelo';
    // 7) sale con la letra del nombre a 2,4x: empieza a su tamaño, crece en el aire y aterriza pequeño en la casilla
    const g = 2.4, fs = parseFloat(cs.fontSize), alto = Math.max(60, Math.min(160, Math.abs(dy) * .3)), pasos = [];
    Object.assign(c.style, { right: (innerWidth - r.right) + 'px', top: (r.top + r.height / 2 - fs * g / 2) + 'px', font: '300 ' + fs * g + 'px/1 Newsreader, serif', color: cs.color });
    document.body.append(c);
    for (let i = 0; i <= 16; i++) {
      const k = i / 16, cima = 1.2 / g * 2;
      const e = k < .45 ? 1 / g + (cima - 1 / g) * Math.sin(k / .45 * Math.PI / 2) : cima - (cima - .4 / g) * ((k - .45) / .55);
      pasos.push({ transform: 'translate(' + (dx * k).toFixed(1) + 'px,' + (dy * k - alto * 4 * k * (1 - k)).toFixed(1) + 'px) scale(' + e.toFixed(3) + ')', opacity: k > .85 ? (1 - k) / .15 : 1 });
    }
    const fin = () => c.remove();
    const v = getComputedStyle(document.documentElement), ms = n => parseFloat(v.getPropertyValue(n)) * 1000, cur = n => v.getPropertyValue(n).trim();
    return c.animate(pasos, { duration: ms('--t-vuelo'), easing: cur('--ease-door') }).finished.then(() => { fin(); flota.animate([{ scale: 1 }, { scale: 1.06 }, { scale: 1 }], { duration: ms('--t-pulso'), easing: cur('--ease-out') }); }, fin);
  }

  function alterna(n) {
    const b = $$('.t').find(x => x.dataset.n === n);
    if (elegidos.has(n)) { elegidos.delete(n); b && b.setAttribute('aria-pressed', 'false'); pinta(); }
    else { elegidos.set(n, { min: +b.dataset.min, eur: +b.dataset.eur }); b.setAttribute('aria-pressed', 'true'); pinta(n); }
  }

  const flota = $('.flota');
  $$('.t').forEach(b => { b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', () => alterna(b.dataset.n)); });
  $$('.opc input').forEach(i => i.addEventListener('change', () => pinta()));
  pinta();

  /* ---------- Botón fijo: aparece tras la portada, se esconde en la tarjeta ---------- */
  let pasoPortada = false, enCita = false;
  ver = () => flota.classList.toggle('ver', pasoPortada && !enCita && elegidos.size > 0);
  new IntersectionObserver(([e]) => { pasoPortada = !e.isIntersecting && e.boundingClientRect.top < 0; ver(); }).observe($('.portada'));
  new IntersectionObserver(([e]) => { enCita = e.isIntersecting; ver(); }, { rootMargin: '0px 0px -30% 0px' }).observe($('.cita'));

  /* ---------- El nombre de lado a lado: la "l" toca el margen derecho ---------- */
  const nombre = $('.nombre'), palabra = $('.nombre__palabra');
  function ajusta() {
    if (document.fonts && !document.fonts.check('300 100px Melodrama')) return; // con la letra de reserva saldría otro ancho y daría un salto
    palabra.style.fontSize = '100px';
    const r = palabra.getBoundingClientRect(), caja = nombre.clientWidth;
    palabra.style.fontSize = (100 * caja / r.width).toFixed(2) + 'px';
  }
  ajusta(); document.fonts && document.fonts.ready.then(ajusta);
  let rz; addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(ajusta); });

  /* ---------- Plano: el recorrido desde la puerta avanza con el scroll ---------- */
  const piso = $('#piso'), ruta = $('#recorrido'), tu = $('.plano__tu');
  const L = ruta.getTotalLength();
  const paradas = [['sala', 442], ['cabina', 817], ['fons', 1162], ['galeria', 1457]]; // largo del recorrido al cruzar cada puerta
  const habs = Object.fromEntries($$('.plano a').map(a => [a.dataset.hab, a]));
  ruta.style.strokeDasharray = L;
  function recorre(k) {
    const d = L * k;
    ruta.style.strokeDashoffset = L - d;
    const p = ruta.getPointAtLength(d);
    tu.setAttribute('cx', p.x); tu.setAttribute('cy', p.y);
    for (const [h, umbral] of paradas) habs[h].classList.toggle('lit', d >= umbral);
  }
  const escena = $('.piso__escena'), ancho = matchMedia('(min-width: 900px)');
  const fotos = $$('.ventana__fotos img'), rail = $('.ventana__rail');
  let sala = 0;
  function ventana(d) {
    const i = paradas.filter(([, u]) => d >= u).length;
    if (i === sala) return;
    fotos.forEach(f => f.classList.remove('fue')); fotos[sala].classList.replace('on', 'fue'); fotos[i].classList.add('on'); // 4) la nueva abre su puerta sobre la anterior
    rail.style.transform = 'translateY(' + (-64 * i) + 'px)';
    sala = i;
  }
  if (quieto) recorre(1);
  else {
    let pedido = false;
    const mide = () => {
      pedido = false;
      const vh = innerHeight;
      let k;
      if (ancho.matches) { // plano fijado: el recorrido sigue a la escena de 250vh y se para en la galería al final
        const r = escena.getBoundingClientRect();
        k = Math.min(1, Math.max(0, -r.top / (r.height - vh) * 1.1));
      } else {
        const r = piso.getBoundingClientRect();
        k = Math.min(1, Math.max(0, (vh * .75 - r.top) / (r.height * .8)));
      }
      recorre(k);
      if (ancho.matches) ventana(L * k);
    };
    addEventListener('scroll', () => { if (!pedido) { pedido = true; requestAnimationFrame(mide); } }, { passive: true });
    mide();
  }

  /* ---------- c) d) f) Un solo bucle rAF: rueda suave, parallax de las puertas y la luz de la galería.
     Solo corre mientras algo se mueve; con reduced-motion no arranca. ---------- */
  if (!quieto) {
    const piezas = [], vh = () => innerHeight, lim = v => Math.max(-1, Math.min(1, v));
    let id = 0;
    const bucle = () => { let sigue = false; for (const f of piezas) sigue = f() | sigue; id = sigue ? requestAnimationFrame(bucle) : 0; };
    const despierta = () => { if (!id) id = requestAnimationFrame(bucle); };
    // -1 cuando el centro del bloque está abajo de la pantalla, 1 cuando ya ha subido
    const paso = el => { const r = el.getBoundingClientRect(); return lim((vh() / 2 - r.top - r.height / 2) / (vh() / 2 + r.height / 2)); };

    /* f) Rueda con inercia (lerp .1, ×.8), solo con ratón. El scroll sigue siendo el nativo (scrollTo), así el plano fijado no se entera. */
    if (matchMedia('(pointer: fine)').matches) {
      const raiz = document.documentElement;
      let meta = scrollY, pos = scrollY, conduce = false;
      addEventListener('wheel', e => {
        if (e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        if (!conduce) meta = pos = scrollY;
        const d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? vh() : 1);
        meta = Math.max(0, Math.min(raiz.scrollHeight - vh(), meta + d * .8));
        e.preventDefault();
        if (!conduce) { conduce = true; raiz.style.scrollBehavior = 'auto'; }
        despierta();
      }, { passive: false });
      addEventListener('scroll', () => { if (!conduce) meta = pos = scrollY; }, { passive: true });
      piezas.push(() => {
        if (!conduce) return false;
        pos += (meta - pos) * .1;
        if (Math.abs(meta - pos) < .5) { pos = meta; conduce = false; raiz.style.scrollBehavior = ''; }
        scrollTo(0, pos);
        return conduce;
      });
    }

    /* c) La puerta se abre al entrar (desde la bisagra, en CSS) y la foto de dentro va con retraso: ±4 %, lerp .12 */
    const puertas = $$('.hab__foto').map(f => ({ f, img: f.querySelector('img'), y: 0, ver: false }));
    /* Se observa la imagen y no el marco: el marco recortado del todo (clip-path al 100 %) no cuenta como visible en Chrome y la puerta de la derecha no se abría */
    const abre = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.closest('.hab__foto').classList.add('abierta'); abre.unobserve(e.target); } }), { rootMargin: '0px 0px -18% 0px' });
    const mira = new IntersectionObserver(es => { es.forEach(e => { puertas.find(p => p.img === e.target).ver = e.isIntersecting; }); despierta(); }, { rootMargin: '15% 0px' });
    puertas.forEach(p => { abre.observe(p.img); mira.observe(p.img); });
    /* Red de seguridad: si se llega de un salto (enlace, tarjeta) y el observador no avisa, la puerta se abre igual */
    const repasa = () => { for (const p of puertas) { if (p.f.classList.contains('abierta')) continue; const r = p.f.getBoundingClientRect(); if (r.top < innerHeight * .82 && r.bottom > 0) p.f.classList.add('abierta'); } };
    addEventListener('scroll', repasa, { passive: true }); addEventListener('scrollend', repasa);
    piezas.push(() => {
      let mueve = false;
      for (const p of puertas) {
        if (!p.ver) continue;
        const meta = paso(p.f) * 4;
        p.y += (meta - p.y) * .12;
        if (Math.abs(meta - p.y) > .01) mueve = true;
        p.img.style.translate = '0 ' + p.y.toFixed(3) + '%';
      }
      return mueve;
    });

    /* d) Luz de la galería: el scroll mueve el sol (desplaza y gira la sombra) y el ratón la empuja ±1,5 % */
    const luz = $('.galeria__luz');
    let luzVer = false, cx = 0, cy = 0, lx = 0, ly = 0, lr = 0;
    new IntersectionObserver(([e]) => { luzVer = e.isIntersecting; despierta(); }).observe(luz);
    if (matchMedia('(pointer: fine)').matches) {
      luz.addEventListener('pointermove', e => { const r = luz.getBoundingClientRect(); cx = lim((e.clientX - r.left) / r.width * 2 - 1); cy = lim((e.clientY - r.top) / r.height * 2 - 1); despierta(); });
      luz.addEventListener('pointerleave', () => { cx = cy = 0; despierta(); });
    }
    piezas.push(() => {
      if (!luzVer) return false;
      const k = paso(luz), tx = -k * 3 + cx * 1.5, ty = k * 2 + cy * 1.5, tr = k * 2.5;
      lx += (tx - lx) * .08; ly += (ty - ly) * .08; lr += (tr - lr) * .08;
      luz.style.setProperty('--lx', lx.toFixed(3) + '%');
      luz.style.setProperty('--ly', ly.toFixed(3) + '%');
      luz.style.setProperty('--lr', lr.toFixed(3) + 'deg');
      return Math.abs(tx - lx) + Math.abs(ty - ly) + Math.abs(tr - lr) > .01;
    });

    addEventListener('scroll', despierta, { passive: true });
    despierta();

    /* 3) Títulos: cada palabra en su ranura; al entrar suben por líneas (60 ms entre líneas) y se dibuja el filete.
       5) La carta de la cabina se dibuja raya a raya */
    const titulos = $$('.h2');
    titulos.forEach(h => {
      const palabras = h.textContent.trim().split(/\s+/);
      h.textContent = '';
      palabras.forEach((w, i) => { const a = document.createElement('span'), b = document.createElement('span'); a.className = 'pal'; b.textContent = w; a.append(b); h.append(a); if (i < palabras.length - 1) h.append(' '); });
    });
    $$('.hab--cabina .t').forEach((t, i) => t.style.setProperty('--i', i));
    const entra = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      if (el.matches('.h2')) { const pals = $$('.pal', el), tops = [...new Set(pals.map(q => q.offsetTop))]; pals.forEach(q => q.style.setProperty('--l', tops.indexOf(q.offsetTop))); }
      el.classList.add('dentro'); entra.unobserve(el);
    }), { rootMargin: '0px 0px -12% 0px' });
    titulos.forEach(h => entra.observe(h));
    entra.observe($('.hab--cabina .carta'));
  }

  /* ---------- Horario: hoy marcado y abierto ahora (hora de Barcelona) ---------- */
  const ahora = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Madrid' }));
  const dia = ahora.getDay(), h = ahora.getHours() + ahora.getMinutes() / 60;
  const fila = $('.horario tr[data-d="' + dia + '"]'); fila && fila.classList.add('hoy');
  const cierra = dia >= 1 && dia <= 5 ? 20 : dia === 6 ? 14 : 0;
  const abierto = cierra && h >= 10 && h < cierra;
  const marca = $('[data-ahora]');
  marca.classList.toggle('si', !!abierto);
  marca.textContent = abierto ? 'Abierto, cierra a las ' + cierra + ':00' : (dia === 6 && h >= 14) || dia === 0 ? 'Cerrado, abre el lunes a las 10:00' : h < 10 && cierra ? 'Abre hoy a las 10:00' : 'Cerrado, abre mañana a las 10:00';
})();
