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
  const KEY = 'si-sede';
  const MAX_KM = 60;
  // Estos enlaces no cambian: osito y listados donde cada sede ya tiene su número.
  const FIXED = '.assistant-contact, .location-card, #location-menu, #selected-location-whatsapp, #selected-location-phone, #sede-dialog';
  let current = null;
  let pending = null; // acción en espera de que el usuario elija sede
  let manual = false;

  const store = {
    get() { try { return localStorage.getItem(KEY); } catch { return null; } },
    set(id) { try { localStorage.setItem(KEY, id); } catch { /* sin almacenamiento */ } }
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
    #sede-dialog button{display:block;width:100%;margin-top:8px;padding:10px}`;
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
    store.set(sede.id);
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
    dialog.innerHTML = '<h2>¿En qué ciudad quieres atención?</h2>';
    list.forEach((sede) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = sede.name;
      button.addEventListener('click', () => {
        manual = true;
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
      apply(nearest, 'Sede más cercana');
    }, () => {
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

  const saved = SEDES.find((s) => s.id === store.get());
  if (saved) apply(saved);
  locate(false);
})();
