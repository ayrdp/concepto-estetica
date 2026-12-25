/* Entresòl v2 (concepto): la visita al piso atada al scroll, las cartas y Tu cita. Sin librerias. */
(() => {
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const mueve = document.documentElement.classList.contains('mueve');
  const EASE = 'cubic-bezier(.19,1,.22,1)', movil = matchMedia('(max-width:899px)');
  const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), suave = t => t * t * (3 - 2 * t), espera = ms => new Promise(r => setTimeout(r, ms));

  /* ---------- Todo lo que se toca responde donde esta el dedo ---------- */
  addEventListener('pointerdown', e => {
    const b = e.target.closest?.('.bt,.t,.b'); if (!b) return;
    const r = b.getBoundingClientRect(), t0 = performance.now();
    b.style.setProperty('--x', e.clientX - r.left + 'px'); b.style.setProperty('--y', e.clientY - r.top + 'px');
    b.classList.add('toca');
    const suelta = () => { setTimeout(() => b.classList.remove('toca'), Math.max(0, 140 - (performance.now() - t0))); removeEventListener('pointerup', suelta); removeEventListener('pointercancel', suelta); };
    addEventListener('pointerup', suelta); addEventListener('pointercancel', suelta);
  }, { passive: true });
  $$('.bt').forEach(b => b.addEventListener('pointerenter', e => {
    if (e.pointerType !== 'mouse') return;
    const r = b.getBoundingClientRect();
    b.style.setProperty('--x', e.clientX - r.left + 'px'); b.style.setProperty('--y', e.clientY - r.top + 'px');
  }));

  /* ---------- Cifras: rueda solo la que cambia ---------- */
  const trozos = s => s.match(/\d|[^\d]+/g) || [];
  function cifra(el, texto, sube = true, ms = 380) {
    if (el.dataset.v === texto) return;
    const antes = el.dataset.v ? trozos(el.dataset.v) : null, ahora = trozos(texto);
    el.dataset.v = texto; el.textContent = '';
    ahora.forEach((t, i) => {
      const v = antes && antes[antes.length - ahora.length + i], c = document.createElement('span'); c.className = 'cf';
      const n = document.createElement('u'); n.textContent = t; c.append(n); el.append(c);
      if (!mueve || !antes || v === t) return;
      const d = sube ? 100 : -100, o = { duration: ms, easing: EASE, delay: (ahora.length - 1 - i) * 18, fill: 'backwards' };
      n.animate([{ transform: `translateY(${d}%)` }, { transform: 'none' }], o);
      if (v) { const s = document.createElement('u'); s.textContent = v; s.setAttribute('aria-hidden', 'true'); c.append(s); s.animate([{ transform: 'none' }, { transform: `translateY(${-d}%)` }], { ...o, fill: 'both' }).finished.then(() => s.remove(), () => {}); }
    });
  }

  /* ---------- Tu cita ---------- */
  const elegidos = new Map(), filas = $$('.t'), tarjeta = $('.tarjeta'), lista = $('.lista'), suma = $('.suma'), sumaN = $('[data-suma]'), citas = $$('[data-cita]'), tots = $$('[data-tot]'), wa = $('.bt--wa');
  const durac = m => m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '') : m + ' min';
  function cuenta() { let min = 0, eur = 0; for (const d of elegidos.values()) { min += d.min; eur += d.eur; } return { min, eur }; }
  function mensaje() {
    const f = $('input[name=franja]:checked').value, s = $('input[name=semana]:checked').value, { min, eur } = cuenta();
    if (!elegidos.size) return `Hola, quería pedir cita en Entresòl. Me iría mejor ${f}, ${s}.`;
    return `Hola, quería pedir cita en Entresòl para:\n${[...elegidos].map(([n, d]) => `- ${n} (${d.min} min, ${d.eur} €)`).join('\n')}\nTotal aproximado: ${durac(min)}, ${eur} €\nMe iría mejor ${f}, ${s}. Gracias.`;
  }
  const enlace = () => { wa.href = 'https://wa.me/?text=' + encodeURIComponent(mensaje()); };
  function cifras(sube) {
    const { min, eur } = cuenta(), n = elegidos.size, ms = sube ? 380 : 200;
    document.body.classList.toggle('vacio', !n);
    tots.forEach(t => cifra(t, n ? durac(min) + ', ' + eur + ' €' : 'Toca lo que quieras', sube, ms));
    citas.forEach(t => { cifra(t, n ? 'Tu cita, ' + eur + ' €' : 'Pedir cita', sube, ms); t.parentNode.setAttribute('aria-label', n ? `Tu cita: ${eur} euros` : 'Pedir cita'); });
    cifra(sumaN, durac(min) + ', ' + eur + ' €', sube, ms);
  }
  function vuela(b) {
    const de = b.querySelector('b'), r = de.getBoundingClientRect(), a = b.closest('.ficha__t').querySelector('.tot__n').getBoundingClientRect();
    const c = document.createElement('span'); c.className = 'vuelo'; c.textContent = de.textContent; c.style.color = getComputedStyle(b).color; document.body.append(c);
    const x0 = r.right - c.offsetWidth, y0 = r.top, x1 = a.right - c.offsetWidth, y1 = Math.min(innerHeight + 10, a.top + (a.height - c.offsetHeight) / 2), alto = Math.min(90, 34 + Math.abs(x1 - x0) * .12), P = [];
    for (let i = 0; i <= 18; i++) { const k = i / 18; P.push({ transform: `translate(${x0 + (x1 - x0) * k}px,${y0 + (y1 - y0) * k - alto * 4 * k * (1 - k)}px) scale(${1 + .55 * Math.sin(Math.PI * k)})`, opacity: k > .86 ? (1 - k) / .14 : 1 }); }
    return c.animate(P, { duration: 450, easing: 'cubic-bezier(.45,.05,.35,1)' }).finished.finally(() => c.remove());
  }
  let nuevas = false, tarjetaVer = false;
  function alterna(n, desde) {
    const b = filas.find(x => x.dataset.n === n), pone = !elegidos.has(n);
    if (pone) elegidos.set(n, { min: +b.dataset.min, eur: +b.dataset.eur }); else elegidos.delete(n);
    b.setAttribute('aria-pressed', pone); $$('.mas').forEach(m => m.dataset.de === n && m.setAttribute('aria-pressed', pone));
    if (pone) {
      navigator.vibrate?.(8); nuevas = true;
      const li = document.createElement('li'), d = elegidos.get(n); li.dataset.n = n;
      li.innerHTML = '<div><span></span><small></small><b></b><button class="quitar" type="button">Quitar</button></div>';
      const [a, m, e, q] = li.firstChild.children; a.textContent = n; m.textContent = d.min + ' min'; e.textContent = d.eur + ' €'; q.setAttribute('aria-label', 'Quitar ' + n); q.onclick = () => alterna(n);
      lista.append(li);
    } else {
      const li = $$('li', lista).find(x => x.dataset.n === n && !x.fuera);
      if (li) { li.fuera = 1; const f = () => li.remove(); if (mueve && tarjetaVer) li.animate([{ gridTemplateRows: '1fr', opacity: 1 }, { gridTemplateRows: '0fr', opacity: 0 }], { duration: 200, easing: 'ease-out', fill: 'forwards' }).finished.then(f, f); else f(); }
    }
    tarjeta.classList.toggle('llena', elegidos.size > 0); suma.hidden = !elegidos.size; enlace();
    const { min, eur } = cuenta(); $('[data-aviso]').textContent = elegidos.size ? `Total aproximado: ${durac(min)}, ${eur} euros` : 'Cita vacía';
    if (pone && mueve && desde) vuela(desde).then(() => cifras(true)); else cifras(pone);
  }
  filas.forEach(b => b.addEventListener('click', () => alterna(b.dataset.n, b)));
  $$('.mas').forEach(m => m.addEventListener('click', () => alterna(m.dataset.de)));
  $$('.opc input').forEach(i => i.addEventListener('change', enlace));
  cifras(true); enlace();

  /* Cae la baldosa y deja el sello: cuando la tarjeta esta a la vista con algo nuevo */
  const baldosa = $('.baldosa'), sello = $('.sello');
  async function cae() {
    const O = { fill: 'forwards' };
    sello.style.opacity = 0;
    await baldosa.animate([{ transform: 'translateY(-190px) rotate(13deg) scale(1.35)', opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.55,0,1,.45)', ...O }).finished;
    tarjeta.animate([{ transform: 'none' }, { transform: 'translateY(4px) rotate(.25deg)' }, { transform: 'none' }], { duration: 220, easing: 'ease-out' });
    await baldosa.animate([{ transform: 'none' }, { transform: 'scale(1.04,.95)' }, { transform: 'none' }], { duration: 90, ...O }).finished;
    sello.style.opacity = ''; await espera(240);
    baldosa.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-46px) rotate(-5deg)', opacity: 0 }], { duration: 260, easing: 'ease-in', ...O });
  }
  new IntersectionObserver(([e]) => { tarjetaVer = e.isIntersecting; if (tarjetaVer && nuevas && elegidos.size) { nuevas = false; if (mueve) cae(); } }, { threshold: .4 }).observe(tarjeta);

  /* ---------- Botones fijos ---------- */
  const barra = $('.barra'), sig = $('[data-sig]'), fija = $('.fija');
  // en el movil la barra se aparta mientras hay carta debajo: la carta ya trae su total y su boton
  const cartas = $$('.ficha__t'), tapa = () => cartas.some(c => { const r = c.getBoundingClientRect(); return r.top < innerHeight - 90 && r.bottom > innerHeight - 90; });
  const cita = $('.cita'), esconde = () => { const f = cita.getBoundingClientRect().top < innerHeight * .65; barra.classList.toggle('fuera', f || (movil.matches && tapa())); fija.classList.toggle('fuera', f); };
  addEventListener('scroll', esconde, { passive: true }); esconde();

  /* Las barras del navegador llevan el color de la habitacion */
  const barras = $('meta[name=theme-color]'), calle = $('.carrer');
  let placa = '', suelo = '';
  function tine() {
    const c = calle.getBoundingClientRect().top < innerHeight * .5 ? '#4a170d' : cita.getBoundingClientRect().top < innerHeight * .5 ? '#b8431f' : placa || '#bc4726';
    if (c !== suelo) { suelo = c; barras.content = c; document.body.style.backgroundColor = c; }
  }
  addEventListener('scroll', tine, { passive: true });

  if (!mueve) return;

  /* ---------- La visita ---------- */
  const NOM = ['portada', 'sala', 'cabina', 'fons', 'galeria'], PLACA = ['', '#234a38', '#e9a596', '#2b120b', '#e3bf6d'], CLARO = [0, 0, 1, 0, 1];
  const SIG = [['Entrar en el piso', '#sala'], ['Ir a la cabina', '#cabina'], ['Ir al fondo', '#fons'], ['Ir a la galería', '#galeria'], ['Cómo llegar', '#llegar']];
  const FPS = 30, CUADROS = [0, 60, 44, 44, 44];
  const escena = $('.escena'), lienzo = $('canvas'), cx = lienzo.getContext('2d'), portada = $('.portada'), habs = $$('.hab');

  /* ordenador: al irse una ficha hacia arriba, el logo se aparta para no pisarse con su texto */
  const fichas = $$('.ficha'), aparta = () => escena.classList.toggle('pasa', innerWidth > 899 && fichas.some(f => { const r = f.getBoundingClientRect(); return r.top < -24 && r.bottom > 0; }));
  addEventListener('scroll', aparta, { passive: true }); aparta();
  let fotos = [], videos = [], tope = [], meta = [0, 0, 0, 0, 0], ahora = [0, 0, 0, 0, 0], listo = false, sucio = true, tAnt = 0, H = 0, corte = null, ultima = -1, v0 = '';

  function mide() {
    H = escena.offsetHeight; const d = Math.min(devicePixelRatio || 1, movil.matches ? 3 : 2), w = Math.round(innerWidth * d), h = Math.round(H * d);
    if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; }
    tope = habs.map((el, i) => { const y = el.getBoundingClientRect().top + scrollY, tr = parseFloat(getComputedStyle(el).getPropertyValue('--tramo')) / 100 * H; return { a: i ? y - H * .55 : 0, b: y + tr }; });
    sucio = true;
  }
  const llegada = id => { const i = NOM.indexOf(id); return i < 1 ? 0 : Math.ceil(tope[i - 1].b) + 2; };

  function carga() {
    const v = movil.matches ? 'm' : 'd'; if (v === v0) return; v0 = v;
    fotos = NOM.map((n, i) => { const im = new Image; im.decoding = 'async'; if (i < 2) im.src = `img/${n}-${v}.webp`; else im.dataset.src = `img/${n}-${v}.webp`; im.onload = () => { sucio = true; }; return im; });
    videos.forEach(x => x && URL.revokeObjectURL(x.src)); videos = [];
    const ahorro = navigator.connection?.saveData;
    (async () => {
      if (document.readyState !== 'complete') await new Promise(r => addEventListener('load', r, { once: true }));
      await espera(300);
      for (let k = 1; k < 5 && v === v0; k++) {
        if (fotos[k].dataset.src) fotos[k].src = fotos[k].dataset.src;
        if (ahorro) continue;
        try {
          const b = await (await fetch(`img/visita-${k}-${v}.mp4`)).blob(); if (v !== v0) return;
          const x = document.createElement('video'); x.muted = x.playsInline = true; x.setAttribute('muted', ''); x.setAttribute('playsinline', ''); x.preload = 'auto'; x.src = URL.createObjectURL(b);
          x.addEventListener('seeked', () => { x.f = x.pide; sucio = true; });
          x.addEventListener('loadeddata', () => { x.va = 1; sucio = true; });
          x.load(); videos[k] = x; despierta(x);
        } catch { /* sin video: la visita pasa de una habitacion a otra con un fundido */ }
      }
    })();
  }
  // iOS no pinta fotogramas de un video hasta que se ha reproducido una vez
  const despierta = x => x.play().then(() => { x.pause(); x.ok = 1; x.pide = -1; sucio = true; }, () => {});
  addEventListener('touchend', () => videos.forEach(x => x && !x.ok && despierta(x)), { passive: true });

  function pon(im, a = 1) {
    const iw = im.videoWidth || im.naturalWidth || im.width, ih = im.videoHeight || im.naturalHeight || im.height; if (!iw || a <= 0) return;
    const W = lienzo.width, h = Math.max(lienzo.height, W * ih / iw), w = h * iw / ih;
    cx.globalAlpha = a; cx.drawImage(im, (W - w) / 2, (lienzo.height - h) * (movil.matches ? .17 : .2), w, h); cx.globalAlpha = 1;
  }
  const hay = im => im && im.complete && im.naturalWidth;

  function busca(x, i) {
    if (!x || !x.va || !x.ok) return;
    const f = Math.round(lim(ahora[i]) * (CUADROS[i] - 1));
    if (x.pide !== f && !x.seeking) { x.pide = f; x.currentTime = (f + .5) / FPS; }
  }
  function pinta(t) {
    let k = 0; for (let i = 1; i < 5; i++) if (ahora[i] > 0) k = i;
    const p = k ? ahora[k] : 0;
    // los videos vecinos esperan colocados en el fotograma que tocara
    videos.forEach(busca);
    if (!sucio && !corte) return; sucio = false;
    if (!k || p <= 0) { if (hay(fotos[0])) pon(fotos[0]); }
    else if (p >= 1) { if (hay(fotos[k])) pon(fotos[k]); else sucio = true; }
    else {
      const x = videos[k], A = fotos[k - 1], B = fotos[k];
      if (x && x.f >= 0 && x.va) { pon(x); if (hay(A)) pon(A, 1 - p / .05); if (hay(B)) pon(B, (p - .94) / .05); }
      else { if (hay(A)) pon(A); if (hay(B)) pon(B, suave(lim((p - .35) / .3))); }
    }
    if (corte) { const a = 1 - (t - corte.t) / 480; if (a <= 0) corte = null; else { cx.globalAlpha = suave(a); cx.drawImage(corte.im, 0, 0); cx.globalAlpha = 1; } }
  }

  function estado() {
    let k = 0; for (let i = 1; i < 5; i++) if (ahora[i] >= .5) k = i;
    portada.classList.toggle('sale', ahora[1] > .035);
    habs.forEach((el, i) => {
      const en = ahora[i + 1] > .985 && !(ahora[i + 2] > .01);
      if (en !== el.classList.contains('en')) { el.classList.toggle('en', en); banderas($$('.b', el), en); }
    });
    if (k === ultima) return; ultima = k;
    escena.dataset.en = NOM[k]; escena.style.color = CLARO[k] ? '#2b120b' : ''; escena.style.setProperty('--placa', PLACA[k]); placa = PLACA[k]; tine();
    cifra(sig, SIG[k][0], true, 320); sig.href = SIG[k][1];
  }
  const banderas = (bs, en) => bs.forEach((b, i) => { clearTimeout(b.tm); if (en) b.tm = setTimeout(() => b.classList.remove('alta'), 120 + i * 90); else b.classList.add('alta'); });
  $$('.hab .b').forEach(b => b.classList.add('alta'));

  function bucle(t) {
    const dt = Math.min(64, t - tAnt || 16); tAnt = t; const y = scrollY;
    for (let i = 1; i < 5; i++) meta[i] = lim((y - tope[i - 1].a) / (tope[i - 1].b - tope[i - 1].a));
    const q = 1 - Math.exp(-dt / 120);
    for (let i = 1; i < 5; i++) if (ahora[i] !== meta[i]) { ahora[i] += (meta[i] - ahora[i]) * q; if (Math.abs(meta[i] - ahora[i]) < .0015) ahora[i] = meta[i]; sucio = true; }
    pinta(t); estado(); requestAnimationFrame(bucle);
  }

  /* Ir a una habitacion: la de al lado se recorre; las de mas lejos, con un fundido */
  let yendo = 0;
  function va(id, foco) {
    const i = NOM.indexOf(id), y = i >= 0 ? llegada(id) : $('#' + id).getBoundingClientRect().top + scrollY, y0 = scrollY;
    let aqui = 0; for (let j = 1; j < 5; j++) if (ahora[j] >= .5) aqui = j;
    const cerca = i >= 0 ? Math.abs(i - aqui) <= 1 && Math.abs(y - y0) < H * 3.4 : Math.abs(y - y0) < H * 1.6;
    cancelAnimationFrame(yendo); yendo = 0;
    const fin = () => { if (foco) { const h = $('h1,h2', $('#' + (i === 0 ? 'inicio' : id))); if (h) { h.tabIndex = -1; h.style.outline = 'none'; setTimeout(() => h.focus({ preventScroll: true }), 700); } } };
    if (!cerca) {
      const im = document.createElement('canvas'); im.width = lienzo.width; im.height = lienzo.height; im.getContext('2d').drawImage(lienzo, 0, 0);
      scrollTo(0, y); if (i >= 0) { for (let j = 1; j < 5; j++) ahora[j] = meta[j] = j <= i ? 1 : 0; if (fotos[i].dataset.src && !fotos[i].src) fotos[i].src = fotos[i].dataset.src; corte = { im, t: performance.now() }; sucio = true; }
      return fin();
    }
    const D = lim(Math.abs(y - y0) / H * 900, 500, 1900), t0 = performance.now();
    const paso = t => { const k = lim((t - t0) / D); scrollTo(0, y0 + (y - y0) * suave(k)); if (k < 1) yendo = requestAnimationFrame(paso); else { yendo = 0; fin(); } };
    yendo = requestAnimationFrame(paso);
  }
  ['wheel', 'touchstart', 'keydown'].forEach(e => addEventListener(e, () => { cancelAnimationFrame(yendo); yendo = 0; }, { passive: true }));
  addEventListener('click', e => {
    const a = e.target.closest?.('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey) return;
    let id = a.getAttribute('href').slice(1); if (id === 'inicio') id = 'portada'; if (id !== 'portada' && !document.getElementById(id)) return;
    e.preventDefault(); va(id, true);
  });

  /* Se encienden las luces, de la sala a la galeria, y cada banderita se clava con la suya */
  const LUZ = {
    d: ['7.50% 48.94%,32.89% 38.34%,41.21% 61.96%,42.05% 74.7%,15.20% 88.74%,12.48% 75.99%', '32.89% 38.34%,45.95% 32.89%,55.77% 54.85%,55.76% 67.53%,42.05% 74.7%,34.07% 50.77%', '45.95% 32.89%,64.99% 24.94%,76.75% 44.6%,75.61% 57.16%,55.76% 67.53%,46.43% 45.2%', '64.53% 37.04%,64.99% 24.94%,80.36% 18.52%,102.23% 48.38%,99.66% 60.98%,82.98% 70.55%'],
    m: ['6.32% 36%,44.63% 28.6%,69.28% 41.14%,68.69% 47.24%,30.37% 55.5%,7.98% 42.14%', '29.48% 49.49%,69.28% 41.14%,84.64% 48.95%,83.45% 54.97%,44.31% 63.82%,30.37% 55.5%', '43.96% 57.92%,84.64% 48.95%,111.45% 62.59%,109.12% 68.41%,68.66% 78.35%,44.31% 63.82%', '44.53% 78.66%,111.45% 62.59%,138.16% 76.17%,134.59% 81.75%,68.35% 99.35%,44.89% 84.18%']
  };
  async function luces() {
    const luz = $('.luz'), im = $('.luz img'), bs = $$('.portada .b');
    if (scrollY > 40 || location.hash) { luz.style.opacity = 1; escena.classList.add('encendida'); return; }
    bs.forEach(b => b.classList.add('alta'));
    await Promise.race([im.decode().catch(() => {}), espera(4000)]);
    const T = LUZ[movil.matches ? 'm' : 'd'].map((p, i) => {
      const c = luz.cloneNode(true); c.className = 'trozo'; c.style.clipPath = `polygon(${p})`; c.style.opacity = 0; luz.before(c); c.firstChild.lastElementChild.alt = '';
      setTimeout(() => bs[i].classList.remove('alta'), 260 + i * 140 + 180);
      return c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 260 + i * 140, easing: EASE, fill: 'forwards' }).finished;
    });
    await Promise.all(T); await luz.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, fill: 'forwards' }).finished; luz.style.opacity = 1; escena.classList.add('encendida');
    $$('.trozo').forEach(c => c.remove());
  }

  carga(); mide(); luces(); requestAnimationFrame(bucle);
  let ancho = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== ancho || !movil.matches) { ancho = innerWidth; carga(); mide(); } });
  addEventListener('load', mide); document.fonts?.ready.then(mide); new ResizeObserver(mide).observe($('.visita'));
  if (NOM.includes(location.hash.slice(1))) addEventListener('load', () => { mide(); va(location.hash.slice(1)); });
})();
