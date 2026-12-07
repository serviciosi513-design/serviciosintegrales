const navItems = document.querySelectorAll('.nav-item');
const nav = document.querySelector('.main-nav');
const menuToggle = document.querySelector('.menu-toggle');
const contactMenuToggle = document.querySelector('.header-contact');
const locationMenu = document.querySelector('#location-menu');
const heroVideo = document.querySelector('.hero-video');
const scrollProgress = document.querySelector('.scroll-progress span');
let scrollProgressFrame = 0;

// Selecciona el GIF del asistente según el tema real de la página.
const assistantThemeImages = document.querySelectorAll('.chatbot-mascot-image[data-theme-light][data-theme-dark]');
const systemDarkMode = window.matchMedia('(prefers-color-scheme: dark)');
const assistantThemeIsDark = () => {
  const root = document.documentElement;
  const body = document.body;
  const explicitTheme = (root.dataset.theme || body.dataset.theme || '').toLowerCase();
  if (explicitTheme === 'dark' || ['dark', 'theme-dark', 'dark-mode'].some((name) => root.classList.contains(name) || body.classList.contains(name))) return true;
  if (explicitTheme === 'light' || ['light', 'theme-light', 'light-mode'].some((name) => root.classList.contains(name) || body.classList.contains(name))) return false;

  const colorIsDark = (color) => {
    const channels = color.match(/[\d.]+/g)?.map(Number);
    if (!channels || channels.length < 3 || (channels.length > 3 && channels[3] < 0.05)) return null;
    return (0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]) / 255 < 0.48;
  };
  return colorIsDark(getComputedStyle(body).backgroundColor)
    ?? colorIsDark(getComputedStyle(root).backgroundColor)
    ?? systemDarkMode.matches;
};
const updateAssistantTheme = () => {
  const dark = assistantThemeIsDark();
  assistantThemeImages.forEach((image) => {
    const source = dark ? image.dataset.themeDark : image.dataset.themeLight;
    if (image.getAttribute('src') !== source) image.setAttribute('src', source);
    image.closest('.assistant-avatar')?.classList.toggle('is-theme-dark', dark);
  });
};
updateAssistantTheme();
const assistantThemeObserver = new MutationObserver(updateAssistantTheme);
[document.documentElement, document.body].forEach((element) => assistantThemeObserver.observe(element, {
  attributes: true,
  attributeFilter: ['class', 'style', 'data-theme'],
}));
systemDarkMode.addEventListener?.('change', updateAssistantTheme);

// Reúne todas las entidades en una sola pista continua y accesible.
const entityGallery = document.querySelector('.entity-gallery');
if (entityGallery) {
  const groups = [...entityGallery.querySelectorAll('.entity-group')];
  if (groups.length > 1) {
    const allCards = groups.flatMap((group) => [...group.querySelectorAll(':scope > .entity-grid > .entity-tile')]);
    const combinedGroup = document.createElement('div');
    const combinedGrid = document.createElement('div');
    combinedGroup.className = 'entity-group entity-all-group';
    combinedGrid.className = 'entity-grid';
    allCards.forEach((card) => combinedGrid.append(card));
    combinedGroup.append(combinedGrid);
    groups.forEach((group) => group.remove());
    const disclaimer = entityGallery.querySelector('.entity-disclaimer');
    entityGallery.insertBefore(combinedGroup, disclaimer);
  }
}

// Convierte el carrusel unificado en una pista infinita.
document.querySelectorAll('.entity-grid').forEach((grid) => {
  const cards = [...grid.querySelectorAll(':scope > .entity-tile')];
  if (cards.length < 2) return;

  grid.classList.add('is-entity-carousel');
  const track = document.createElement('div');
  const firstSet = document.createElement('div');
  const secondSet = document.createElement('div');
  track.className = 'entity-marquee-track';
  firstSet.className = 'entity-marquee-set';
  secondSet.className = 'entity-marquee-set';
  cards.forEach((card) => {
    card.draggable = false;
    card.querySelectorAll('img').forEach((image) => { image.draggable = false; });
    firstSet.append(card);
  });
  track.append(firstSet, secondSet);
  grid.append(track);

  const cloneCard = (card) => {
    const clone = card.cloneNode(true);
    clone.draggable = false;
    clone.setAttribute('aria-hidden', 'true');
    clone.inert = true;
    clone.querySelectorAll('a, button').forEach((item) => item.setAttribute('tabindex', '-1'));
    clone.querySelectorAll('img').forEach((image) => { image.alt = ''; image.draggable = false; });
    return clone;
  };

  let cloneIndex = 0;
  const minimumSetWidth = () => grid.clientWidth + (cards[0].getBoundingClientRect().width || 240);
  while (firstSet.scrollWidth < minimumSetWidth() && cloneIndex < 16) {
    firstSet.append(cloneCard(cards[cloneIndex % cards.length]));
    cloneIndex += 1;
  }
  [...firstSet.children].forEach((card) => secondSet.append(cloneCard(card)));
  const duration = Math.max(22, Math.round(firstSet.scrollWidth / 120));
  track.style.setProperty('--entity-marquee-duration', `${duration}s`);

  // Destaca las tarjetas al cruzar el centro y reduce su escala hacia los bordes.
  const focusCards = [...firstSet.children, ...secondSet.children];
  const reducedMotion = ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  let focusFrame = 0;
  const updateCardFocus = () => {
    focusFrame = 0;
    if (reducedMotion.matches || document.visibilityState !== 'visible') return;
    const bounds = grid.getBoundingClientRect();
    if (bounds.bottom < 0 || bounds.top > window.innerHeight) return;
    const center = bounds.left + bounds.width / 2;
    const reach = Math.max(1, bounds.width * 0.82);
    focusCards.forEach((card) => {
      const rect = card.getBoundingClientRect();
      const distance = Math.min(1, Math.abs(center - (rect.left + rect.width / 2)) / reach);
      const focus = 1 - distance;
      card.style.setProperty('--entity-card-scale', (0.48 + focus * 0.56).toFixed(3));
      card.style.setProperty('--entity-card-opacity', (0.4 + focus * 0.6).toFixed(3));
      card.style.zIndex = String(Math.round(focus * 20));
    });
    focusFrame = window.requestAnimationFrame(updateCardFocus);
  };
  const startCardFocus = () => {
    if (!focusFrame && !reducedMotion.matches && document.visibilityState === 'visible') {
      focusFrame = window.requestAnimationFrame(updateCardFocus);
    }
  };
  if ('IntersectionObserver' in window) {
    const focusObserver = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) startCardFocus();
      else if (focusFrame) { window.cancelAnimationFrame(focusFrame); focusFrame = 0; }
    });
    focusObserver.observe(grid);
  } else startCardFocus();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') startCardFocus();
    else if (focusFrame) { window.cancelAnimationFrame(focusFrame); focusFrame = 0; }
  });
  reducedMotion.addEventListener?.('change', () => {
    if (reducedMotion.matches && focusFrame) { window.cancelAnimationFrame(focusFrame); focusFrame = 0; }
    else startCardFocus();
  });
});

// Pausa las pistas infinitas mientras se arrastran para que el gesto controle el desplazamiento.
document.querySelectorAll('.entity-grid.is-entity-carousel').forEach((container) => {
  const track = container.querySelector('.entity-marquee-track');
  if (!track) return;
  let startX = 0;
  let startTime = 0;
  let startScroll = 0;
  let animation = null;
  let dragging = false;
  let moved = false;

  container.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    // El gesto se inicia directamente sobre la tarjeta blanca del logo.
    const dragCard = event.target.closest('.entity-tile');
    if (!dragCard || !event.target.closest('.entity-tile-logo')) return;
    animation = track.getAnimations().find((item) => item.playState !== 'finished') || null;
    if (!animation && container.scrollWidth <= container.clientWidth) return;
    startX = event.clientX;
    startTime = Number(animation?.currentTime) || 0;
    startScroll = container.scrollLeft;
    moved = false;
    dragging = true;
    animation?.pause();
    container.classList.add('is-dragging');
    // Capturamos la tarjeta para conservar su clic normal si no hubo arrastre.
    dragCard.setPointerCapture(event.pointerId);
  });

  container.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const delta = event.clientX - startX;
    if (Math.abs(delta) > 5) moved = true;
    if (!moved) return;
    event.preventDefault();
    if (animation) {
      const travel = Math.max(1, track.scrollWidth / 2);
      const duration = animation.effect?.getTiming().duration;
      const durationMs = typeof duration === 'number' ? duration : 32000;
      // Este carrusel avanza de -50% a 0: al arrastrar a la derecha,
      // adelantamos la animación para que las tarjetas sigan el puntero.
      const nextTime = startTime + (delta / travel) * durationMs;
      animation.currentTime = ((nextTime % durationMs) + durationMs) % durationMs;
    } else container.scrollLeft = startScroll - delta;
  });

  const finishDrag = () => {
    if (!dragging) return;
    dragging = false;
    container.classList.remove('is-dragging');
    animation?.play();
    animation = null;
  };

  container.addEventListener('pointerup', finishDrag);
  container.addEventListener('pointercancel', finishDrag);
  container.addEventListener('lostpointercapture', finishDrag);
  container.addEventListener('click', (event) => {
    if (!moved) return;
    event.preventDefault();
    event.stopPropagation();
    moved = false;
  }, true);
});

if (heroVideo) {
  // Mobile browsers only allow reliable autoplay when the video is muted and inline.
  heroVideo.autoplay = true;
  heroVideo.loop = true;
  heroVideo.muted = true;
  heroVideo.defaultMuted = true;
  heroVideo.volume = 0;
  heroVideo.playsInline = true;
  heroVideo.setAttribute('autoplay', '');
  heroVideo.setAttribute('muted', '');
  heroVideo.setAttribute('playsinline', '');
  heroVideo.setAttribute('webkit-playsinline', '');
  heroVideo.setAttribute('x5-playsinline', '');
  heroVideo.controls = false;
  heroVideo.removeAttribute('controls');

  const startHeroVideo = () => {
    if (document.visibilityState === 'hidden' || !heroVideo.paused) return;
    const playback = heroVideo.play();
    if (playback && typeof playback.catch === 'function') {
      playback.catch(() => {
        // Some phones delay autoplay until media is ready or the first screen interaction.
        heroVideo.dataset.autoplayBlocked = 'true';
      });
    }
  };

  ['loadedmetadata', 'loadeddata', 'canplay', 'canplaythrough'].forEach((eventName) => {
    heroVideo.addEventListener(eventName, startHeroVideo);
  });
  window.addEventListener('pageshow', startHeroVideo);
  window.addEventListener('online', startHeroVideo);
  document.addEventListener('visibilitychange', startHeroVideo);
  document.addEventListener('pointerdown', startHeroVideo, { once: true, passive: true });
  document.addEventListener('touchstart', startHeroVideo, { once: true, passive: true });
  startHeroVideo();
}

const updateScrollProgress = () => {
  if (!scrollProgress || scrollProgressFrame) return;
  scrollProgressFrame = window.requestAnimationFrame(() => {
    const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollableHeight > 0 ? Math.min(1, window.scrollY / scrollableHeight) : 0;
    scrollProgress.style.transform = `scaleX(${progress})`;
    scrollProgressFrame = 0;
  });
};

window.addEventListener('scroll', updateScrollProgress, { passive: true });
window.addEventListener('resize', updateScrollProgress, { passive: true });
updateScrollProgress();

if (contactMenuToggle && locationMenu) {
  contactMenuToggle.addEventListener('click', () => {
    const willOpen = locationMenu.hidden;
    locationMenu.hidden = !willOpen;
    contactMenuToggle.setAttribute('aria-expanded', String(willOpen));
    document.body.classList.toggle('locations-open', willOpen);
  });

  document.addEventListener('click', (event) => {
    if (!event.target.closest('.header-contact-wrap')) {
      locationMenu.hidden = true;
      contactMenuToggle.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('locations-open');
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      locationMenu.hidden = true;
      contactMenuToggle.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('locations-open');
      contactMenuToggle.focus();
    }
  });
}

// Permite recorrer las sedes arrastrando con mouse o con el dedo.
const locationTrack = document.querySelector('.location-marquee-track');
const locationMarquee = document.querySelector('.location-marquee');
if (locationTrack && locationMarquee) {
  locationMarquee.querySelectorAll('.location-showcase-card').forEach((card) => {
    card.draggable = false;
    card.querySelector('img')?.setAttribute('draggable', 'false');
  });
  let pointerStartX = 0;
  let animationStartTime = 0;
  let dragScrollStart = 0;
  let activeAnimation = null;
  let isDragging = false;
  let moved = false;

  locationMarquee.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const dragCard = event.target.closest('.location-showcase-card');
    if (!dragCard) return;
    activeAnimation = locationTrack.getAnimations().find((animation) => animation.playState !== 'finished');
    if (!activeAnimation && locationMarquee.scrollWidth <= locationMarquee.clientWidth) return;
    pointerStartX = event.clientX;
    animationStartTime = Number(activeAnimation.currentTime) || 0;
    dragScrollStart = locationMarquee.scrollLeft;
    moved = false;
    isDragging = true;
    activeAnimation?.pause();
    locationMarquee.classList.add('is-dragging');
    // Mantiene la tarjeta como destino del clic al soltar sin moverla.
    dragCard.setPointerCapture(event.pointerId);
  });

  locationMarquee.addEventListener('pointermove', (event) => {
    if (!isDragging) return;
    const delta = event.clientX - pointerStartX;
    if (Math.abs(delta) > 5) moved = true;
    if (!moved) return;
    if (activeAnimation) {
      const travel = Math.max(1, locationTrack.scrollWidth / 2);
      const timing = activeAnimation.effect?.getTiming();
      const duration = typeof timing?.duration === 'number' ? timing.duration : 42000;
      const nextTime = animationStartTime - (delta / travel) * duration;
      activeAnimation.currentTime = ((nextTime % duration) + duration) % duration;
    } else {
      locationMarquee.scrollLeft = dragScrollStart - delta;
    }
    event.preventDefault();
  });

  const finishLocationDrag = () => {
    if (!isDragging) return;
    isDragging = false;
    locationMarquee.classList.remove('is-dragging');
    activeAnimation?.play();
    activeAnimation = null;
  };

  locationMarquee.addEventListener('pointerup', finishLocationDrag);
  locationMarquee.addEventListener('pointercancel', finishLocationDrag);
  locationMarquee.addEventListener('lostpointercapture', finishLocationDrag);
  locationMarquee.addEventListener('click', (event) => {
    if (!moved) return;
    event.preventDefault();
    event.stopPropagation();
    moved = false;
  }, true);
}

// Abre la foto ampliada al tocar la imagen; el rótulo conserva el enlace a Maps.
const locationPhotoDialog = document.querySelector('#location-lightbox');
const locationPhoto = document.querySelector('#location-lightbox-image');
const locationPhotoCaption = document.querySelector('#location-lightbox-caption');
const closeLocationPhoto = document.querySelector('.location-lightbox-close');
if (locationMarquee && locationPhotoDialog && locationPhoto && locationPhotoCaption) {
  locationMarquee.addEventListener('click', (event) => {
    const card = event.target.closest('.location-showcase-card');
    if (!card || event.target.closest('.location-card-copy')) return;
    event.preventDefault();
    const image = card.querySelector('img');
    const name = card.querySelector('.location-card-copy strong')?.textContent?.trim() || image?.alt || 'Sede';
    if (!image) return;
    locationPhoto.src = image.currentSrc || image.src;
    locationPhoto.alt = name;
    locationPhotoCaption.textContent = name;
    locationPhotoDialog.showModal();
  });

  closeLocationPhoto?.addEventListener('click', () => locationPhotoDialog.close());
  locationPhotoDialog.addEventListener('click', (event) => {
    if (event.target === locationPhotoDialog) locationPhotoDialog.close();
  });
}

navItems.forEach((item) => {
  const trigger = item.querySelector('.nav-trigger');
  trigger.addEventListener('click', () => {
    const willOpen = !item.classList.contains('open');
    navItems.forEach((other) => {
      other.classList.remove('open');
      other.querySelector('.nav-trigger').setAttribute('aria-expanded', 'false');
    });
    item.classList.toggle('open', willOpen);
    trigger.setAttribute('aria-expanded', String(willOpen));
  });
});

document.addEventListener('click', (event) => {
  if (!event.target.closest('.nav-item')) {
    navItems.forEach((item) => {
      item.classList.remove('open');
      item.querySelector('.nav-trigger').setAttribute('aria-expanded', 'false');
    });
  }
});

menuToggle.addEventListener('click', () => {
  const open = nav.classList.toggle('mobile-open');
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
});

nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
  nav.classList.remove('mobile-open');
  menuToggle.setAttribute('aria-expanded', 'false');
}));

document.querySelectorAll('.more-button').forEach((button) => {
  button.addEventListener('click', () => {
    const card = button.closest('.service-card');
    const expanded = card.classList.toggle('expanded');
    button.setAttribute('aria-expanded', String(expanded));
    button.firstChild.textContent = expanded ? 'Ver menos... ' : 'Ver más... ';
  });
});

const revealGroups = [
  { selector: '.section-heading, .faq-heading, .inquiry-intro, .entity-gallery-heading', direction: 'up' },
  { selector: '.benefits article, .service-card, .entity-tile, .review-summary, .review-carousel, .faq-list details, .inquiry-form, .parallax-actions, .footer-main > div', direction: 'up' },
  { selector: '.spotlight-inner > div:first-child, .about-copy, .parallax-content, .contact > div', direction: 'left' },
  { selector: '.spotlight-note, .principles, .parallax-visuals, .contact > .button', direction: 'right' }
];
const revealItems = new Set();
revealGroups.forEach(({ selector, direction }) => {
  document.querySelectorAll(selector).forEach((element) => {
    if (revealItems.has(element)) return;
    revealItems.add(element);
    element.classList.add('scroll-reveal', `scroll-reveal-${direction}`);
    const section = element.closest('section') || document.body;
    const step = Number(section.dataset.revealStep || 0);
    element.style.setProperty('--reveal-delay', `${Math.min(step, 4) * 75}ms`);
    section.dataset.revealStep = String(step + 1);
  });
});

if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      entry.target.classList.toggle('is-visible', entry.isIntersecting);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  revealItems.forEach((element) => revealObserver.observe(element));
} else {
  revealItems.forEach((element) => element.classList.add('is-visible'));
}

const inquiryForm = document.querySelector('#inquiry-form');
if (inquiryForm) {
  inquiryForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!inquiryForm.reportValidity()) return;
    const formData = new FormData(inquiryForm);
    const name = String(formData.get('name') || '').trim();
    const service = String(formData.get('service') || '').trim();
    const message = String(formData.get('message') || '').trim();
    const lines = [
      'Hola, quiero recibir información sobre ' + ({
        'Traslado de EPS': 'traslado de EPS',
        'Afiliación a EPS': 'afiliación a EPS',
        'Afiliación y asesoría en ARL': 'ARL',
        'Orientación en pensiones': 'orientación en pensiones',
        'Cajas de compensación familiar': 'cajas de compensación familiar',
        'Colombianos en el exterior': 'servicios para colombianos en el exterior'
      }[service] || 'seguridad social') + '.',
      'Nombre: ' + name,
      'Trámite de interés: ' + service,
      message ? 'Consulta: ' + message : ''
    ].filter(Boolean);
    window.withSede((sede) => {
      const whatsappUrl = 'https://wa.me/57' + sede.phone + '?text=' + encodeURIComponent(lines.join('\n'));
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    });
  });
}

const parallaxScene = document.querySelector('[data-parallax-scene]');
if (parallaxScene) {
  const parallaxTrigger = parallaxScene.querySelector('[data-parallax-layers]');
  const parallaxLayers = Array.from(parallaxScene.querySelectorAll('[data-parallax-layer]'));
  const parallaxRange = {
    1: [-12, 55],
    2: [-28, 42],
    3: [12, -4]
  };
  const reduceParallax = ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  let parallaxFrame = 0;

  function paintParallax() {
    parallaxFrame = 0;
    if (reduceParallax.matches) {
      parallaxLayers.forEach((layer) => { layer.style.transform = 'translate3d(0, 0, 0)'; });
      return;
    }

    const rect = parallaxTrigger.getBoundingClientRect();
    const viewport = window.innerHeight || document.documentElement.clientHeight;
    if (rect.bottom < 0 || rect.top > viewport) return;

    const progress = Math.max(0, Math.min(1, (viewport - rect.top) / (viewport + rect.height)));
    parallaxLayers.forEach((layer) => {
      const limits = parallaxRange[layer.dataset.parallaxLayer];
      if (!limits) return;
      const yPercent = limits[0] + (limits[1] - limits[0]) * progress;
      layer.style.transform = 'translate3d(0, ' + yPercent + '%, 0)';
    });
  }

  function scheduleParallax() {
    if (!parallaxFrame) parallaxFrame = window.requestAnimationFrame(paintParallax);
  }

  window.addEventListener('scroll', scheduleParallax, {passive:true});
  window.addEventListener('resize', scheduleParallax, {passive:true});
  window.addEventListener('load', scheduleParallax, {once:true});
  reduceParallax.addEventListener('change', scheduleParallax);
  parallaxLayers.forEach((layer) => {
    layer.querySelectorAll('img').forEach((image) => image.addEventListener('load', scheduleParallax, {once:true}));
  });
  scheduleParallax();
}



// Contadores que se activan al entrar en pantalla
(() => {
  const counters = document.querySelectorAll('.stat-number[data-count]');
  if (!counters.length) return;
  const reduceMotion = ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }).matches;
  const animate = (el) => {
    const target = Number(el.dataset.count || 0);
    const duration = reduceMotion ? 0 : 1450;
    if (!duration) { el.textContent = target.toLocaleString('es-CO'); return; }
    const start = performance.now();
    const frame = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(target * eased).toLocaleString('es-CO');
      if (progress < 1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    // Si el navegador pausa las animaciones (ahorro de batería), igual muestra el valor final.
    window.setTimeout(() => { el.textContent = target.toLocaleString('es-CO'); }, duration + 700);
  };
  if (!('IntersectionObserver' in window)) { counters.forEach(animate); return; }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      animate(entry.target);
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.45 });
  counters.forEach((counter) => observer.observe(counter));
})();

// Selector de sedes: actualiza la ficha y los accesos directos al elegir un pin.
(() => {
  const cityPins = document.querySelectorAll('[data-city-select]');
  const locationImage = document.querySelector('#selected-location-image');
  if (!cityPins.length || !locationImage) return;

  const locations = {
    'armenia-norte': {
      name: 'Armenia · Norte',
      address: 'Calle 1A Norte #12-32, Edificio 1A, Local 1A-2, Armenia, Quindío',
      phone: '+573160657164',
      displayPhone: '316 065 7164',
      whatsapp: 'https://wa.me/573160657164',
      map: 'https://maps.app.goo.gl/wyiJF9q3mJzUWV769',
      image: 'assets__locations__sede-armenia-norte.jpg',
      imageAlt: 'Fachada de la sede Armenia Norte'
    },
    itagui: {
      name: 'Itagüí',
      address: 'Cra. 52D #76-67, Local 1173, Centro Comercial Platino Plaza, Itagüí',
      phone: '+573044382174',
      displayPhone: '304 438 2174',
      whatsapp: 'https://wa.me/573044382174',
      map: 'https://maps.app.goo.gl/6SEycFaKD1zyuzig7?g_st=ic',
      image: 'assets__locations__sede-itagui.jpg',
      imageAlt: 'Fachada de la sede de Itagüí'
    },
    bogota: {
      name: 'Bogotá',
      address: 'Transversal 80A #65J-15 Sur, Local 207, segundo piso, Bogotá',
      phone: '+573042838902',
      displayPhone: '304 283 8902',
      whatsapp: 'https://wa.me/573042838902',
      map: 'https://maps.app.goo.gl/8D7ET8e8AxB8oQTp7',
      image: 'assets__locations__sede-bogota.jpg',
      imageAlt: 'Fachada de la sede de Bogotá'
    },
    pereira: {
      name: 'Pereira Centro',
      address: 'Calle 19 #5-73, Local 207B, Centro Empresarial Plazoleta, Pereira, Risaralda',
      phone: '+573148934777',
      displayPhone: '314 893 4777',
      whatsapp: 'https://wa.me/573148934777',
      map: 'https://maps.app.goo.gl/92WzkqeSgBpE5hQr9',
      image: 'assets__locations__sede-pereira.webp',
      imageAlt: 'Fachada de la sede Pereira Centro'
    },
    dosquebradas: {
      name: 'Pereira - Dosquebradas',
      address: 'Dosquebradas, Risaralda',
      phone: '+573219506736',
      displayPhone: '321 950 6736',
      whatsapp: 'https://wa.me/573219506736',
      map: 'https://maps.app.goo.gl/ktZg7KK5QaWG3NHs5?g_st=ic',
      image: 'assets__locations__sede-pereira-dosquebradas.jpg',
      imageAlt: 'Recepción de la sede Pereira - Dosquebradas'
    },
    manizales: {
      name: 'Manizales',
      address: 'Carrera 22 #29-29, Centro Comercial Parque Caldas, Local PB7, Manizales',
      phone: '+573246702676',
      displayPhone: '324 670 2676',
      whatsapp: 'https://wa.me/573246702676',
      map: 'https://maps.app.goo.gl/5PBJG7VUM5ECJBMe6',
      image: 'assets__locations__sede-manizales.jpg',
      imageAlt: 'Fachada de la sede de Manizales'
    },
    'armenia-centro': {
      name: 'Armenia · Centro',
      address: 'Calle 18 #13-25, Local 18, Armenia, Quindío',
      phone: '+573215944976',
      displayPhone: '321 594 4976',
      whatsapp: 'https://wa.me/573215944976',
      map: 'https://maps.app.goo.gl/kBPFCaAg5a14Bx8N7?g_st=ic',
      image: 'assets__locations__sede-armenia-centro.jpg',
      imageAlt: 'Fachada de la sede Armenia Centro'
    }
  };

  const selectedName = document.querySelector('#selected-location-name');
  const selectedAddress = document.querySelector('#selected-location-address');
  const selectedPhone = document.querySelector('#selected-location-phone');
  const selectedWhatsapp = document.querySelector('#selected-location-whatsapp');
  const selectedMap = document.querySelector('#selected-location-map');

  cityPins.forEach((pin) => {
    pin.addEventListener('click', () => {
      const location = locations[pin.dataset.citySelect];
      if (!location) return;
      cityPins.forEach((otherPin) => {
        const selected = otherPin === pin;
        otherPin.classList.toggle('is-selected', selected);
        otherPin.setAttribute('aria-pressed', String(selected));
      });
      locationImage.style.opacity = '0.35';
      window.setTimeout(() => { locationImage.style.opacity = '1'; }, 900);
      window.setTimeout(() => {
        locationImage.onload = () => { locationImage.style.opacity = '1'; };
        locationImage.src = location.image;
        locationImage.alt = location.imageAlt;
      }, 120);
      selectedName.textContent = location.name;
      selectedAddress.textContent = location.address;
      selectedPhone.href = `tel:${location.phone}`;
      selectedPhone.querySelector('span').textContent = location.displayPhone;
      selectedWhatsapp.href = location.whatsapp;
      selectedMap.href = location.map;
    });
  });
})();

// Presenta las secciones al entrar en pantalla sin repetir la animación.
(() => {
  const reduceMotion = ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }).matches;
  const revealItems = document.querySelectorAll([
    '.stats-heading', '.stat-card', '.section-heading', '.service-card',
    '.about-copy', '.principles', '.location-showcase-heading',
    '.locations-explorer-heading', '.colombia-map-card', '.selected-location-card',
    '.inquiry-intro', '.inquiry-form', '.faq-heading', '.faq-list'
  ].join(','));
  if (!revealItems.length || reduceMotion || !('IntersectionObserver' in window)) return;

  const delayByParent = new Map();
  revealItems.forEach((item) => {
    const parent = item.parentElement;
    const delay = delayByParent.get(parent) || 0;
    item.style.setProperty('--reveal-delay', `${Math.min(delay, 4) * 75}ms`);
    delayByParent.set(parent, delay + 1);
    item.classList.add('scroll-reveal');
  });

  const observer = new IntersectionObserver((entries, activeObserver) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      activeObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -36px 0px' });

  revealItems.forEach((item) => observer.observe(item));
})();


// Garantía de animaciones: nada queda oculto aunque el navegador falle o ahorre batería.
(() => {
  const pending = () => document.querySelectorAll('.scroll-reveal:not(.is-visible)');
  let queued = false;

  // Muestra todo lo que ya está en pantalla (o más arriba) sin depender de IntersectionObserver.
  const revealInView = () => {
    queued = false;
    const limit = window.innerHeight || document.documentElement.clientHeight || 800;
    pending().forEach((item) => {
      if (item.getBoundingClientRect().top < limit * 0.94) item.classList.add('is-visible');
    });
  };
  // Contadores: si siguen en 0 estando a la vista, se muestra el valor final.
  const seen = new WeakMap();
  const fixCounters = () => {
    const limit = window.innerHeight || 800;
    document.querySelectorAll('.stat-number[data-count]').forEach((el) => {
      const target = Number(el.dataset.count || 0);
      const r = el.getBoundingClientRect();
      if (r.top > limit || r.bottom < 0) return;
      const first = seen.get(el) || Date.now();
      seen.set(el, first);
      if (Date.now() - first > 2200 && target && Number(String(el.textContent).replace(/\D/g, '')) === 0) {
        el.textContent = target.toLocaleString('es-CO');
      }
    });
  };
  window.setInterval(fixCounters, 700);

  const queue = () => {
    if (queued) return;
    queued = true;
    (window.requestAnimationFrame || window.setTimeout)(revealInView);
    window.setTimeout(revealInView, 120); // por si el navegador pausa requestAnimationFrame
  };

  ['scroll', 'resize', 'orientationchange', 'touchmove', 'wheel', 'load', 'pageshow', 'hashchange']
    .forEach((name) => window.addEventListener(name, queue, { passive: true }));
  document.addEventListener('visibilitychange', queue);
  document.addEventListener('DOMContentLoaded', queue);

  // Respaldo periódico: se detiene solo cuando ya no queda nada por mostrar.
  const poll = window.setInterval(() => {
    revealInView();
    if (!pending().length) window.clearInterval(poll);
  }, 500);
  queue();

  // Respaldo final: si algo sigue oculto 6 s después de cargar, se muestra para no perder contenido.
  window.addEventListener('load', () => {
    window.setTimeout(() => {
      const limit = (window.innerHeight || 800) * 3;
      pending().forEach((item) => {
        if (item.getBoundingClientRect().top < limit) item.classList.add('is-visible');
      });
    }, 6000);
  });

  // Video de portada: reintenta aunque el modo ahorro bloquee el autoplay.
  const video = document.querySelector('.hero-video');
  if (video) {
    const tryPlay = () => {
      if (!video.paused || document.visibilityState === 'hidden') return;
      const p = video.play();
      if (p && p.catch) p.catch(() => {});
    };
    let tries = 0;
    const retry = window.setInterval(() => {
      tryPlay();
      if (!video.paused || ++tries > 12) window.clearInterval(retry);
    }, 1200);
    ['click', 'touchend', 'scroll', 'keydown'].forEach((name) => {
      window.addEventListener(name, tryPlay, { once: true, passive: true });
    });
  }
})();
