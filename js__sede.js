// Sede según la ubicación del usuario: ajusta los enlaces de WhatsApp y llamada.
// El asistente del osito (.assistant-contact) conserva siempre su número.
(() => {
  // Coordenadas de Google Maps; la de Armenia Centro es aproximada.
  // Si la sede más cercana está a más de MAX_KM, el usuario elige.
  const SEDES = [
    { id: 'armenia-norte', name: 'Armenia · Norte', phone: '3160657164', lat: 4.5430, lng: -75.6621 },
    { id: 'armenia-centro', name: 'Armenia · Centro', phone: '3215944976', lat: 4.5350, lng: -75.6740 },
    { id: 'pereira', name: 'Pereira', phone: '3219506736', lat: 4.8156, lng: -75.6937 },
    { id: 'manizales', name: 'Manizales', phone: '3246702676', lat: 5.0682, lng: -75.5128 },
    { id: 'itagui', name: 'Itagüí', phone: '3044382174', lat: 6.1879, lng: -75.5972 },
    { id: 'bogota', name: 'Bogotá', phone: '3042838902', lat: 4.6057, lng: -74.1875 }
  ];
  // Opción general: usa el teléfono principal de Armenia.
  const PAIS = { id: 'pais', name: 'Todo el país', phone: '3160657164' };
  const KEY = 'si-sede';
  const MODE = 'si-sede-modo'; // 'gps' o 'manual'
  const CONSENT = 'si-consentimiento-v1';
  // Las páginas legales se pueden leer sin pasar por la pantalla de entrada.
  const LEGAL = /aviso-privacidad|politica-tratamiento|terminos-condiciones/.test(location.pathname);
  const MAX_KM = 60;
  // Estos enlaces no cambian: osito y listados donde cada sede ya tiene su número.
  const FIXED = '.assistant-contact, .location-card, #location-menu, #selected-location-whatsapp, #selected-location-phone, #sede-dialog';
  let current = null;
  let pending = null; // acción en espera de que el usuario elija sede
  let manual = false;

  const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch { /* sin almacenamiento */ } }
  };
  const pretty = (p) => `${p.slice(0, 3)} ${p.slice(3, 6)} ${p.slice(6)}`;
  const distance = (a, b) => {
    const rad = Math.PI / 180;
    const h = Math.sin((b.lat - a.lat) * rad / 2) ** 2 +
      Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lng - a.lng) * rad / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
  };

  const links = [...document.querySelectorAll('a[href*="wa.me/"], a[href^="tel:"]')]
    .filter((a) => !a.closest(FIXED));

  const style = document.createElement('style');
  style.textContent = `
    .sede-bar{position:absolute;top:100%;left:0;right:0;display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;justify-content:center;padding:6px 10px;background:#eaf2fb;color:#151d35;font:600 12px Inter,Arial,sans-serif}
    .sede-bar button,#sede-dialog button{font:inherit;cursor:pointer;border:1.5px solid #195cc4;border-radius:20px;background:#fff;color:#195cc4;padding:3px 10px}
    #sede-dialog{border:0;border-radius:18px;padding:24px;width:min(360px,calc(100vw - 32px));font:600 14px Inter,Arial,sans-serif;color:#151d35}
    #sede-dialog::backdrop{background:#11192bb3}
    #sede-dialog h2{font-size:20px;margin:0 0 14px;letter-spacing:0}
    #sede-dialog button{display:block;width:100%;margin-top:8px;padding:10px}
    #sede-gate{box-sizing:border-box;border:0;border-radius:22px;padding:26px;width:min(480px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;font:500 14px/1.5 Inter,Arial,sans-serif;color:#151d35;background:#fff}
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
    #sede-gate :disabled{opacity:.45;cursor:not-allowed}`;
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

  const dialog = document.createElement('dialog');
  dialog.id = 'sede-dialog';
  document.body.append(dialog);

  const apply = (sede, note = 'Tu sede') => {
    current = sede;
    store.set(KEY, sede.id);
    gateDone();
    status.textContent = `📍 ${note}: ${sede.name} · ${pretty(sede.phone)}`;
    links.forEach((a) => {
      const url = a.getAttribute('href');
      a.setAttribute('href', url.startsWith('tel:')
        ? `tel:+57${sede.phone}`
        : url.replace(/wa\.me\/\d+/, `wa.me/57${sede.phone}`));
      // Actualiza el número visible (p. ej. en el pie de página).
      const walker = document.createTreeWalker(a, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        node.nodeValue = node.nodeValue.replace(/3\d{2} \d{3} \d{4}/, pretty(sede.phone));
      }
    });
    document.querySelector(`[data-city-select="${sede.id}"]`)?.click();
  };

  const openList = (origin) => {
    const list = [...SEDES];
    if (origin) list.sort((a, b) => distance(origin, a) - distance(origin, b));
    list.push(PAIS);
    dialog.innerHTML = '<h2>¿En qué ciudad quieres atención?</h2>';
    list.forEach((sede) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = sede.name;
      button.addEventListener('click', () => {
        manual = true;
        store.set(MODE, 'manual');
        apply(sede);
        const action = pending;
        pending = null;
        dialog.close();
        action?.(sede);
      });
      dialog.append(button);
    });
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.textContent = 'Cancelar';
    cancel.addEventListener('click', () => dialog.close());
    dialog.append(cancel);
    if (!dialog.open) dialog.showModal();
  };
  dialog.addEventListener('close', () => { pending = null; });

  const locate = (byUser) => {
    if (byUser) manual = false;
    const fail = () => {
      if (current) return;
      status.textContent = '📍 No pudimos obtener tu ubicación. Elige tu sede';
      if (byUser) openList();
    };
    if (!navigator.geolocation) { fail(); return; }
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (manual) return; // respeta lo que el usuario eligió a mano
      const here = { lat: coords.latitude, lng: coords.longitude };
      const nearest = SEDES.reduce((a, b) => (distance(here, a) <= distance(here, b) ? a : b));
      if (distance(here, nearest) > MAX_KM) {
        if (!current) {
          status.textContent = '📍 No tenemos una sede cerca de ti. Elige dónde quieres atención';
          if (byUser) openList(here);
        } else if (byUser) openList(here);
        return;
      }
      store.set(MODE, 'gps');
      apply(nearest, 'Sede más cercana');
    }, (error) => {
      if (error.code === 1) revoke(); // permiso denegado
      if (gate) return;
      if (byUser) status.textContent = '📍 Activa el permiso de ubicación o elige tu sede';
      fail();
    }, { timeout: 10000, maximumAge: 300000 });
  };

  bar.addEventListener('click', (event) => {
    const action = event.target.dataset.action;
    if (action === 'gps') locate(true);
    if (action === 'list') openList();
  });

  // Sin sede definida, se pregunta antes de abrir WhatsApp o llamar.
  links.forEach((a) => a.addEventListener('click', (event) => {
    if (current) return;
    event.preventDefault();
    openList();
    pending = () => {
      if (a.href.startsWith('tel:')) location.href = a.href;
      else window.open(a.href, '_blank', 'noopener,noreferrer');
    };
  }));

  // Lo usa el formulario de consulta (js__script.js).
  window.withSede = (action) => {
    if (current) { action(current); return; }
    openList();
    pending = action;
  };

  // Pantalla de entrada: exige consentimiento y sede (o ubicación).
  let gate = null;
  function gateDone() {
    if (!gate) return;
    const element = gate;
    gate = null;
    element.close();
    element.remove();
    document.documentElement.style.overflow = '';
  }

  const showGate = () => {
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
          <li><b>Sede elegida y tu aceptación:</b> se guardan en este navegador para no preguntarte de nuevo.</li>
          <li><b>Formulario de consulta</b> (nombre, trámite y mensaje): se usa para armar el mensaje de WhatsApp que tú decides enviar, con el fin de orientarte.</li>
          <li><b>WhatsApp o llamada:</b> la sede recibe tu número y lo que le cuentes, para atender tu solicitud.</li>
        </ul>
        <a href="${base}html__aviso-privacidad.html" target="_blank" rel="noopener">Aviso de Privacidad</a> ·
        <a href="${base}html__politica-tratamiento-datos.html" target="_blank" rel="noopener">Política de Tratamiento de Datos</a>
      </div>
      <label class="gate-check"><input type="checkbox" id="gate-consent"> <span>He leído y autorizo el tratamiento de mis datos como se describe.</span></label>
      <button type="button" class="gate-main" id="gate-gps" disabled>📍 Usar mi ubicación</button>
      <label for="gate-select">O elige dónde quieres atención</label>
      <select id="gate-select" disabled><option value="">Selecciona una opción</option></select>
      <button type="button" class="gate-main" id="gate-enter" disabled>Entrar</button>
      <p class="gate-msg" role="alert"></p>`;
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

    const accept = () => store.set(CONSENT, new Date().toISOString());
    enter.addEventListener('click', () => {
      const sede = [...SEDES, PAIS].find((item) => item.id === select.value);
      if (!check.checked || !sede) return;
      manual = true;
      accept();
      store.set(MODE, 'manual');
      apply(sede);
    });
    gps.addEventListener('click', () => {
      if (!check.checked) return;
      manual = false;
      message.textContent = 'Buscando tu ubicación…';
      const fail = () => { message.textContent = 'No pudimos obtener tu ubicación. Actívala o elige una opción de la lista.'; };
      if (!navigator.geolocation) { fail(); return; }
      navigator.geolocation.getCurrentPosition(({ coords }) => {
        if (!gate || manual) return;
        const here = { lat: coords.latitude, lng: coords.longitude };
        const nearest = SEDES.reduce((a, b) => (distance(here, a) <= distance(here, b) ? a : b));
        if (distance(here, nearest) > MAX_KM) {
          message.textContent = 'No tenemos una sede cerca de ti. Elige una de la lista o "Todo el país".';
          return;
        }
        accept();
        store.set(MODE, 'gps');
        apply(nearest, 'Sede más cercana');
      }, fail, { timeout: 10000, maximumAge: 300000 });
    });

    // No se puede cerrar con Escape.
    const element = gate;
    element.addEventListener('cancel', (event) => event.preventDefault());
    element.addEventListener('close', () => { if (gate === element) element.showModal(); });
    document.documentElement.style.overflow = 'hidden';
    element.showModal();
  };

  // Si entró con ubicación y luego quita el permiso, vuelve la pantalla de entrada.
  const revoke = () => {
    if (LEGAL || gate || store.get(MODE) !== 'gps') return;
    current = null;
    store.set(KEY, '');
    status.textContent = '📍 Elige tu sede para contactarnos';
    if (dialog.open) dialog.close();
    showGate();
  };
  let permission = null;
  const checkPermission = () => {
    if (permission && permission.state !== 'granted') revoke();
  };
  navigator.permissions?.query({ name: 'geolocation' }).then((result) => {
    permission = result;
    result.addEventListener('change', checkPermission);
    // Algunos navegadores no avisan del cambio: se revisa al volver a la página.
    window.addEventListener('focus', checkPermission);
    document.addEventListener('visibilitychange', checkPermission);
    checkPermission();
  }).catch(() => { /* navegador sin API de permisos */ });

  const saved = [...SEDES, PAIS].find((s) => s.id === store.get(KEY));
  if (store.get(CONSENT) && saved) {
    apply(saved);
    if (store.get(MODE) === 'gps') locate(false);
  } else if (!LEGAL) {
    showGate();
  }
})();
