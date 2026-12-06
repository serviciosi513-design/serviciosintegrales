// Sede según la ubicación del usuario: ajusta los enlaces de WhatsApp y llamada.
// Aplica a toda la página, incluido el asistente del osito.
(() => {
  // Coordenadas de Google Maps; la de Armenia Centro es aproximada.
  // Si la sede más cercana está a más de MAX_KM, el usuario elige.
  const SEDES = [
    { id: 'armenia-norte', map: 'https://maps.app.goo.gl/wyiJF9q3mJzUWV769', address: 'Calle 1A Norte #12-32, Edificio 1A, Local 1A-2, Armenia, Quindío', name: 'Armenia · Norte', phone: '3160657164', lat: 4.5430, lng: -75.6621 },
    { id: 'armenia-centro', map: 'https://www.google.com/maps/dir/?api=1&destination=Calle%2018%20%23%2013-25%2C%20Local%2018%2C%20Armenia%2C%20Quind%C3%ADo%2C%20Colombia', address: 'Calle 18 #13-25, Local 18, Armenia, Quindío', name: 'Armenia · Centro', phone: '3215944976', lat: 4.5350, lng: -75.6740 },
    { id: 'pereira', map: 'https://maps.app.goo.gl/92WzkqeSgBpE5hQr9', address: 'Calle 19 #5-73, Local 207B, Centro Empresarial Plazoleta, Pereira, Risaralda', name: 'Pereira', phone: '3219506736', lat: 4.8156, lng: -75.6937 },
    { id: 'manizales', map: 'https://maps.app.goo.gl/5PBJG7VUM5ECJBMe6', address: 'Carrera 22 #29-29, Centro Comercial Parque Caldas, Local PB7, Manizales', name: 'Manizales', phone: '3246702676', lat: 5.0682, lng: -75.5128 },
    { id: 'itagui', map: 'https://www.google.com/maps/dir/?api=1&destination=Cra.%2052D%20%23%2076-67%2C%20Local%201173%2C%20Centro%20Comercial%20Platino%20Plaza%2C%20Itag%C3%BC%C3%AD%2C%20Antioquia%2C%20Colombia', address: 'Cra. 52D #76-67, Local 1173, Centro Comercial Platino Plaza, Itagüí', name: 'Itagüí', phone: '3044382174', lat: 6.1879, lng: -75.5972 },
    { id: 'bogota', map: 'https://maps.app.goo.gl/8D7ET8e8AxB8oQTp7', address: 'Transversal 80A #65J-15 Sur, Local 207, segundo piso, Bogotá', name: 'Bogotá', phone: '3042838902', lat: 4.6057, lng: -74.1875 }
  ];
  // Opción general: usa el teléfono principal de Armenia.
  const PAIS = { id: 'pais', name: 'Todo el país', phone: '3160657164' };
  // Los documentos abiertos desde la pantalla de entrada (?lectura) se leen sin bloqueo.
  const READING = new URLSearchParams(location.search).has('lectura') &&
    /aviso-privacidad|politica-tratamiento|terminos-condiciones/.test(location.pathname);
  const MAX_KM = 60;
  // Estos no cambian: listados donde cada sede ya tiene su propio número.
  const FIXED = '.location-card, #location-menu, #selected-location-whatsapp, #selected-location-phone, #sede-gate';
  // La sede se recuerda al pasar de página; al actualizar se pide de nuevo.
  const KEY = 'si-sede';
  const session = {
    get() { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; } },
    set(value) { try { sessionStorage.setItem(KEY, JSON.stringify(value)); } catch { /* sin almacenamiento */ } },
    clear() { try { sessionStorage.removeItem(KEY); } catch { /* sin almacenamiento */ } }
  };
  const IS_LEGAL = /aviso-privacidad|politica-tratamiento|terminos-condiciones/.test(location.pathname);
  let current = null;
  let byLocation = false; // la sede actual salió de la ubicación del dispositivo
  let gate = null;

  const pretty = (p) => `${p.slice(0, 3)} ${p.slice(3, 6)} ${p.slice(6)}`;
  const distance = (a, b) => {
    const rad = Math.PI / 180;
    const h = Math.sin((b.lat - a.lat) * rad / 2) ** 2 +
      Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lng - a.lng) * rad / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
  };

  const links = [...document.querySelectorAll('a[href*="wa.me/"], a[href^="tel:"]')]
    .filter((a) => !a.closest(FIXED));

  // Textos con teléfono o dirección. En los documentos legales se conserva el domicilio.
  const PHONE = /3\d{2} \d{3} \d{4}/g;
  const ADDRESS = /Calle 1A Norte #12-32, Edificio 1A, Local 1A-2, Armenia, Quindío|Calle 1A Norte # 12-32 · Armenia, Quindío/g;
  const CITY = /(Atención (?:presencial )?en )Armenia/g;
  const texts = [];
  const finder = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (finder.nextNode()) {
    const node = finder.currentNode;
    const parent = node.parentElement;
    if (parent.closest(`${FIXED}, script, style`)) continue;
    const isLink = parent.closest('a[href*="wa.me/"], a[href^="tel:"]');
    const hasPhone = node.nodeValue.match(PHONE) && (isLink || node.nodeValue.includes('316 065 7164'));
    const hasAddress = !IS_LEGAL && (node.nodeValue.match(ADDRESS) || node.nodeValue.match(CITY));
    if (hasPhone || hasAddress) texts.push({ node, original: node.nodeValue });
  }

  // Mensaje inicial de WhatsApp según el tema.
  const TOPICS = [
    [/traslado/i, 'traslado de EPS'],
    [/arl/i, 'ARL'],
    [/pensi/i, 'orientación en pensiones'],
    [/caja/i, 'cajas de compensación familiar'],
    [/eps/i, 'afiliación a EPS']
  ];
  const greeting = (topic) => `Hola, quiero recibir información sobre ${topic}.`;
  const findTopic = (value) => TOPICS.find(([pattern]) => pattern.test(value))?.[1];
  const page = location.pathname.split('/').pop().replace('html__', '').replace('-armenia', '');
  const pageTopic = IS_LEGAL || /^(index\.html)?$/.test(page) ? undefined : findTopic(page);
  const setTopic = (a) => {
    const url = a.getAttribute('href') || '';
    if (!url.includes('wa.me/')) return;
    const text = new URL(url, location.href).searchParams.get('text') || '';
    if (/exterior/i.test(text)) return;
    const topic = pageTopic || findTopic(text) || 'los servicios de SERVICIOS INTEGRALES';
    a.setAttribute('href', `${url.split('?')[0]}?text=${encodeURIComponent(greeting(topic))}`);
  };
  document.querySelectorAll('a[href*="wa.me/"]').forEach(setTopic);
  // La ficha del mapa cambia su enlace después de cargar: se ajusta al usarlo.
  ['pointerdown', 'click'].forEach((type) => document.addEventListener(type, (event) => {
    const a = event.target.closest?.('a');
    if (a) setTopic(a);
  }, true));

  // Bloque "Sede y contacto" del pie de página.
  const footer = [...document.querySelectorAll('.site-footer h3')]
    .find((title) => title.textContent.trim() === 'Sede y contacto')?.parentElement;
  const footerLines = footer ? [...footer.querySelectorAll(':scope > p')] : [];
  const footerMap = footer?.querySelector('a[href*="maps."], a[href*="/maps/"]');
  const updateFooter = (sede) => {
    const main = sede.address ? sede : SEDES[0]; // "Todo el país" muestra Armenia Norte
    if (footerLines[0]) footerLines[0].textContent = main.address;
    footerLines.slice(1).forEach((line) => { line.textContent = `Sede ${main.name}`; });
    footerMap?.setAttribute('href', main.map);
  };

  const style = document.createElement('style');
  style.textContent = `
    .sede-bar{position:absolute;top:100%;left:0;right:0;display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;justify-content:center;padding:6px 10px;background:#eaf2fb;color:#151d35;font:600 12px Inter,Arial,sans-serif}
    .sede-bar button{font:inherit;cursor:pointer;border:1.5px solid #195cc4;border-radius:20px;background:#fff;color:#195cc4;padding:3px 10px}
    #sede-gate{box-sizing:border-box;position:fixed;inset:0;margin:auto;height:fit-content;border:0;border-radius:22px;padding:26px;width:min(480px,calc(100% - 24px));max-width:none;max-height:calc(100% - 24px);overflow:auto;font:500 14px/1.5 Inter,Arial,sans-serif;color:#151d35;background:#fff}
    #sede-gate::backdrop{background:#0b1c38f2}
    #sede-gate h2{margin:0 0 8px;font-size:22px;line-height:1.25;letter-spacing:0;text-align:center}
    #sede-gate p{margin:0 0 12px;text-align:center}
    #sede-gate .gate-data{max-height:190px;overflow:auto;border:1px solid #e2e8f0;border-radius:12px;background:#f4f7fa;padding:12px;font-size:12px}
    #sede-gate ul{margin:6px 0 8px;padding-left:18px;list-style:disc}
    #sede-gate a{color:#195cc4;text-decoration:underline}
    #sede-gate .gate-check{display:flex;gap:10px;align-items:flex-start;margin:14px 0;font-weight:700}
    #sede-gate input{width:18px;height:18px;flex:none}
    #sede-gate select,#sede-gate .gate-main{box-sizing:border-box;width:100%;font:700 14px Inter,Arial,sans-serif;border-radius:12px;padding:12px;margin:6px 0 12px;border:1.5px solid #195cc4}
    #sede-gate select{background:#fff;color:#151d35}
    #sede-gate .gate-main{background:#195cc4;color:#fff;cursor:pointer}
    #sede-gate :disabled{opacity:.45;cursor:not-allowed}
    #sede-gate .gate-cancel{display:block;margin:0 auto;border:0;background:none;color:#195cc4;font:700 13px Inter,Arial,sans-serif;text-decoration:underline;cursor:pointer}
    @media(max-width:480px){#sede-gate{padding:18px 16px;font-size:13px}#sede-gate h2{font-size:19px}}
    @media(max-height:620px){#sede-gate{padding:14px 18px}#sede-gate h2{font-size:18px}#sede-gate .gate-data{max-height:100px}#sede-gate .gate-check{margin:8px 0}#sede-gate select,#sede-gate .gate-main{padding:8px;margin:4px 0 8px}}`;
  document.head.append(style);

  const bar = document.createElement('div');
  bar.className = 'sede-bar';
  bar.innerHTML = '<span role="status">📍 Elige tu sede para contactarnos</span><button type="button" data-action="gps">Usar mi ubicación</button><button type="button" data-action="list">Elegir sede</button>';
  const header = document.querySelector('header');
  if (header) header.append(bar); else document.body.prepend(bar);
  const status = bar.querySelector('span');
  // Baja el contenido para que la barra no lo tape.
  const content = document.querySelector('main');
  if (content && header && window.ResizeObserver) {
    new ResizeObserver(() => { content.style.marginTop = `${bar.offsetHeight}px`; }).observe(bar);
  }

  const apply = (sede, note = 'Tu sede') => {
    current = sede;
    status.textContent = `📍 ${note}: ${sede.name} · ${pretty(sede.phone)}`;
    links.forEach((a) => {
      const url = a.getAttribute('href');
      a.setAttribute('href', url.startsWith('tel:')
        ? `tel:+57${sede.phone}`
        : url.replace(/wa\.me\/\d+/, `wa.me/57${sede.phone}`));
    });
    texts.forEach(({ node, original }) => {
      let value = original.replace(PHONE, pretty(sede.phone));
      if (!IS_LEGAL) {
        const city = sede.address ? sede.name.split(' ·')[0] : 'Armenia';
        value = value.replace(ADDRESS, sede.address || SEDES[0].address).replace(CITY, `$1${city}`);
      }
      node.nodeValue = value;
    });
    updateFooter(sede);
    document.querySelector(`[data-city-select="${sede.id}"]`)?.click();
  };

  // Ventana de consentimiento y sede.
  function closeGate() {
    if (!gate) return;
    const element = gate;
    gate = null;
    element.close();
    element.remove();
    document.documentElement.style.overflow = '';
  }

  function showGate({ cancellable = false, after } = {}) {
    if (gate) return;
    const base = location.pathname.endsWith('/') ? '' : './';
    gate = document.createElement('dialog');
    gate.id = 'sede-gate';
    gate.setAttribute('aria-labelledby', 'sede-gate-title');
    gate.innerHTML = `
      <h2 id="sede-gate-title">Bienvenido a SERVICIOS INTEGRALES</h2>
      <p>Para continuar, acepta el uso de datos y dinos dónde quieres atención.</p>
      <div class="gate-data" tabindex="0">
        <strong>Qué datos usamos y para qué</strong>
        <ul>
          <li><b>Ubicación</b> (solo si la autorizas): para sugerirte la sede más cercana. Se calcula en tu navegador; no guardamos ni recibimos tus coordenadas.</li>
          <li><b>Sede elegida y tu aceptación:</b> se recuerdan en esta pestaña mientras navegas; al actualizar la página se piden de nuevo.</li>
          <li><b>Formulario de consulta</b> (nombre, trámite y mensaje): se usa para armar el mensaje de WhatsApp que tú decides enviar, con el fin de orientarte.</li>
          <li><b>WhatsApp o llamada:</b> la sede recibe tu número y lo que le cuentes, para atender tu solicitud.</li>
        </ul>
        <a href="${base}html__aviso-privacidad.html?lectura" target="_blank" rel="noopener">Aviso de Privacidad</a> ·
        <a href="${base}html__politica-tratamiento-datos.html?lectura" target="_blank" rel="noopener">Política de Tratamiento de Datos</a>
      </div>
      <label class="gate-check"><input type="checkbox" id="gate-consent"> <span>He leído y autorizo el tratamiento de mis datos como se describe.</span></label>
      <button type="button" class="gate-main" id="gate-gps" disabled>📍 Usar mi ubicación</button>
      <label for="gate-select">O elige dónde quieres atención</label>
      <select id="gate-select" disabled><option value="">Selecciona una opción</option></select>
      <button type="button" class="gate-main" id="gate-enter" disabled>Entrar</button>
      <p class="gate-msg" role="alert"></p>
      ${cancellable ? '<button type="button" class="gate-cancel">Cancelar</button>' : ''}`;
    document.body.append(gate);

    const check = gate.querySelector('#gate-consent');
    const gps = gate.querySelector('#gate-gps');
    const select = gate.querySelector('#gate-select');
    const enter = gate.querySelector('#gate-enter');
    const message = gate.querySelector('.gate-msg');
    [...SEDES, PAIS].forEach((sede) => select.add(new Option(sede.name, sede.id)));

    const refresh = () => {
      gps.disabled = select.disabled = !check.checked;
      enter.disabled = !check.checked || !select.value;
    };
    check.addEventListener('change', refresh);
    select.addEventListener('change', refresh);

    const choose = (sede, fromLocation) => {
      byLocation = fromLocation;
      closeGate();
      session.set({ id: sede.id, byLocation: fromLocation });
      apply(sede, fromLocation ? 'Sede más cercana' : 'Tu sede');
      after?.(sede);
    };
    gate.querySelector('.gate-cancel')?.addEventListener('click', closeGate);
    let request = 0; // descarta respuestas de ubicación que ya no aplican
    enter.addEventListener('click', () => {
      const sede = [...SEDES, PAIS].find((item) => item.id === select.value);
      if (!check.checked || !sede) return;
      request += 1;
      choose(sede, false);
    });
    gps.addEventListener('click', () => {
      if (!check.checked) return;
      const mine = ++request;
      const element = gate;
      const stale = () => mine !== request || gate !== element || !check.checked;
      message.textContent = 'Buscando tu ubicación…';
      const fail = () => { if (!stale()) message.textContent = 'No pudimos obtener tu ubicación. Actívala o elige una opción de la lista.'; };
      if (!navigator.geolocation) { fail(); return; }
      navigator.geolocation.getCurrentPosition(({ coords }) => {
        if (stale()) return;
        const here = { lat: coords.latitude, lng: coords.longitude };
        const nearest = SEDES.reduce((a, b) => (distance(here, a) <= distance(here, b) ? a : b));
        if (distance(here, nearest) > MAX_KM) {
          message.textContent = 'No tenemos una sede cerca de ti. Elige una de la lista o "Todo el país".';
          return;
        }
        choose(nearest, true);
      }, fail, { timeout: 10000, maximumAge: 300000 });
    });

    // La pantalla de entrada no se puede cerrar con Escape.
    const element = gate;
    element.addEventListener('cancel', (event) => {
      event.preventDefault();
      if (cancellable) closeGate();
    });
    element.addEventListener('close', () => { if (gate === element) element.showModal(); });
    document.documentElement.style.overflow = 'hidden';
    element.showModal();
  }

  bar.addEventListener('click', (event) => {
    if (event.target.dataset.action) showGate({ cancellable: true });
  });

  // Sin sede definida (modo lectura), se pide antes de abrir WhatsApp o llamar.
  links.forEach((a) => a.addEventListener('click', (event) => {
    if (current) return;
    event.preventDefault();
    showGate({
      cancellable: true,
      after: () => {
        if (a.href.startsWith('tel:')) location.href = a.href;
        else window.open(a.href, '_blank', 'noopener,noreferrer');
      }
    });
  }));

  // Lo usa el formulario de consulta (js__script.js).
  window.withSede = (action) => {
    if (current) action(current);
    else showGate({ cancellable: true, after: action });
  };

  // Si entró con ubicación y luego quita el permiso, vuelve la pantalla de entrada.
  navigator.permissions?.query({ name: 'geolocation' }).then((permission) => {
    const verify = () => {
      if (!byLocation || permission.state === 'granted') return;
      byLocation = false;
      current = null;
      session.clear();
      status.textContent = '📍 Elige tu sede para contactarnos';
      closeGate();
      showGate();
    };
    if (permission.state === 'denied') verify();
    permission.addEventListener('change', verify);
    window.addEventListener('focus', verify);
    document.addEventListener('visibilitychange', verify);
  }).catch(() => { /* navegador sin API de permisos */ });

  // Recupera la sede elegida en otra página de esta misma pestaña.
  const restore = () => {
    const saved = session.get();
    const sede = saved && [...SEDES, PAIS].find((item) => item.id === saved.id);
    if (sede) {
      byLocation = saved.byLocation;
      closeGate();
      apply(sede, byLocation ? 'Sede más cercana' : 'Tu sede');
    } else if (!READING) {
      current = null;
      showGate();
    }
  };
  // Al actualizar la página se olvida la sede y se vuelve a pedir.
  if (!READING && performance.getEntriesByType('navigation')[0]?.type === 'reload') session.clear();
  window.addEventListener('pageshow', (event) => { if (event.persisted) restore(); });
  restore();
})();
