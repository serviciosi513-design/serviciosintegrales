const navItems = document.querySelectorAll('.nav-item');
const nav = document.querySelector('.main-nav');
const menuToggle = document.querySelector('.menu-toggle');
const contactMenuToggle = document.querySelector('.header-contact');
const locationMenu = document.querySelector('#location-menu');
const heroVideo = document.querySelector('.hero-video');
const scrollProgress = document.querySelector('.scroll-progress span');
let scrollProgressFrame = 0;

if (heroVideo) {
  heroVideo.muted = true;
  heroVideo.defaultMuted = true;
  heroVideo.playsInline = true;

  const startHeroVideo = () => {
    if (document.visibilityState === 'hidden' || !heroVideo.paused) return;
    const playback = heroVideo.play();
    if (playback && typeof playback.catch === 'function') playback.catch(() => {});
  };

  heroVideo.addEventListener('loadeddata', startHeroVideo, { once: true });
  heroVideo.addEventListener('canplay', startHeroVideo, { once: true });
  window.addEventListener('pageshow', startHeroVideo);
  document.addEventListener('visibilitychange', startHeroVideo);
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
      'Hola, quiero recibir orientación sobre seguridad social.',
      'Nombre: ' + name,
      'Trámite de interés: ' + service,
      message ? 'Consulta: ' + message : ''
    ].filter(Boolean);
    const whatsappUrl = 'https://wa.me/573160657164?text=' + encodeURIComponent(lines.join('\n'));
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  });
}

const reviewStage = document.querySelector('.review-stage');
if (reviewStage) {
  const additionalReviews = [
    { initials: 'LS', name: 'Lyla Sülh', color: 'avatar-lilac', text: 'Prestan un excelente servicio, totalmente recomendado, muchísimas gracias por la asesoría y atención' },
    { initials: 'CT', name: 'Carlos Eugenio Torres Giraldo', color: 'avatar-mint', text: 'Super eficientes me ayudaron con los pagos y gestión de mi pensión y por 7 años' },
    { initials: 'BV', name: 'Bryan Valencia', color: 'avatar-sky', text: 'Excelente atención y gran agilidad en los trámites' },
    { initials: 'JM', name: 'Jose Gregorio Mota C.', color: 'avatar-violet', text: 'Prestan un excelente servicio y son 100% recomendados' },
    { initials: 'LR', name: 'Leidy Carolina Rendón Echeverry', color: 'avatar-mint', text: 'Excelente atención, súper recomendados' },
    { initials: 'GC', name: 'Gian Karlo Cruz Barreto', color: 'avatar-sky', text: 'Fino me ayudaron mucho asi da gusto contratar servicio las mejores pues ahi se me cuidan 😆' },
    { initials: 'SE', name: 'Santiago Estepa Rendon (Chase the GSD)', color: 'avatar-lilac', text: 'Muy diligentes con las asesorías, los recomiendo 👍' },
    { initials: 'VB', name: 'Valentina Beltran', color: 'avatar-violet', text: 'Excelente atención tengo todos mis servicios con ellos y son muy correctos, nunca tengo inconvenientes con mis servicios en la eps ni en la caja de compensación' },
    { initials: 'LG', name: 'Lina Maria Gonzalez', color: 'avatar-blue', text: 'Muy serios, súper responsables, yo estaba en una Eps que no me servía para nada y ellos me asesoraron, me hicieron el traslado y pago con ellos la sólo salud y vivo muy feliz con el servicio prestado' },
    { initials: 'AT', name: 'Andrés Torres Grisales', color: 'avatar-mint', text: 'Muy claros con la información y muy diligentes ante cualquier solicitud' },
    { initials: 'YU', name: 'Yessica Alejandra Uribe Ramirez', color: 'avatar-sky', text: 'Súper recomendados, me ayudaron con un trámite ante la Eps que nadie me daba solución y servicios integrales lo logró, de verdad muchas gracias 🙏🏻🙏🏻🙏🏻🫶🏻' }
  ];
  const reviewUrl = reviewStage.querySelector('a')?.href || '#testimonios';
  additionalReviews.forEach((review) => {
    const card = document.createElement('article');
    card.className = 'review-card';
    card.dataset.review = '';
    const header = document.createElement('header');
    const avatar = document.createElement('span');
    avatar.className = 'review-avatar ' + review.color;
    avatar.textContent = review.initials;
    const author = document.createElement('div');
    author.className = 'review-author';
    const name = document.createElement('strong');
    name.textContent = review.name;
    const stars = document.createElement('span');
    stars.className = 'stars';
    stars.textContent = '★★★★★';
    author.append(name, stars);
    const google = document.createElement('span');
    google.className = 'google-icon';
    google.setAttribute('aria-label', 'Google');
    google.textContent = 'G';
    header.append(avatar, author, google);
    const summary = document.createElement('p');
    summary.textContent = review.text;
    const link = document.createElement('a');
    link.href = reviewUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.innerHTML = 'Ver opinión en Google <span>↗</span>';
    card.append(header, summary, link);
    reviewStage.append(card);
  });
  const reviewCount = reviewStage.querySelectorAll('[data-review]').length;
  const reviewMore = document.querySelector('.review-more');
  if (reviewMore) {
    reviewStage.classList.add('is-collapsed');
    reviewMore.hidden = reviewCount <= 3;
    reviewMore.addEventListener('click', () => {
      const expanded = reviewStage.classList.toggle('is-expanded');
      reviewStage.classList.toggle('is-collapsed', !expanded);
      reviewMore.setAttribute('aria-expanded', String(expanded));
      reviewMore.textContent = expanded ? 'Mostrar menos reseñas' : `Ver todas las reseñas (${reviewCount})`;
      if (!expanded) document.querySelector('#testimonios')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    });
    reviewMore.textContent = `Ver todas las reseñas (${reviewCount})`;
  }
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
  const reduceParallax = window.matchMedia('(prefers-reduced-motion: reduce)');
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
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
      image: 'asset__locations__sede-armenia.jpg',
      imageAlt: 'Fachada de la sede Armenia Norte'
    },
    itagui: {
      name: 'Itagüí',
      address: 'Cra. 52D #76-67, Local 1173, Centro Comercial Platino Plaza, Itagüí',
      phone: '+573044382174',
      displayPhone: '304 438 2174',
      whatsapp: 'https://wa.me/573044382174',
      map: 'https://www.google.com/maps/search/?api=1&query=Cra+52D+%2376-67+Local+1173+Centro+Comercial+Platino+Plaza+Centro+de+la+Moda+Itag%C3%BC%C3%AD+Antioquia',
      image: 'asset__locations__sede-itagui.jpg',
      imageAlt: 'Fachada de la sede de Itagüí'
    },
    bogota: {
      name: 'Bogotá',
      address: 'Transversal 80A #65J-15 Sur, Local 207, segundo piso, Bogotá',
      phone: '+573042838902',
      displayPhone: '304 283 8902',
      whatsapp: 'https://wa.me/573042838902',
      map: 'https://www.google.com/maps/search/?api=1&query=Transversal+80A+%2365J-15+Sur+Local+207+segundo+piso+Bogot%C3%A1+Colombia',
      image: 'asset__original-pages__afiliaciones_sede.webp',
      imageAlt: 'Asesora en un punto de atención en Bogotá'
    },
    pereira: {
      name: 'Pereira',
      address: 'Calle 19 #5-73, Local 207B, Centro Empresarial Plazoleta, Pereira, Risaralda',
      phone: '+573219506736',
      displayPhone: '321 950 6736',
      whatsapp: 'https://wa.me/573219506736',
      map: 'https://www.google.com/maps/search/?api=1&query=Calle+19+%235-73+Local+207B+Centro+Empresarial+Plazoleta+Pereira+Risaralda+Colombia',
      image: 'asset__locations__sede-pereira.png',
      imageAlt: 'Fachada de la sede de Pereira'
    },
    manizales: {
      name: 'Manizales',
      address: 'Carrera 22 #29-29, Centro Comercial Parque Caldas, Local PB7, Manizales',
      phone: '+573246702676',
      displayPhone: '324 670 2676',
      whatsapp: 'https://wa.me/573246702676',
      map: 'https://www.google.com/maps/search/?api=1&query=Carrera+22+%2329-29+Centro+Comercial+Parque+Caldas+Local+PB7+Manizales+Colombia',
      image: 'asset__locations__sede-manizales.jpg',
      imageAlt: 'Fachada de la sede de Manizales'
    },
    'armenia-centro': {
      name: 'Armenia · Centro',
      address: 'Calle 18 #13-25, Local 18, Armenia, Quindío',
      phone: '+573215944976',
      displayPhone: '321 594 4976',
      whatsapp: 'https://wa.me/573215944976',
      map: 'https://www.google.com/maps/search/?api=1&query=Calle+18+%2313-25+Local+18+Armenia+Quind%C3%ADo+Colombia',
      image: 'asset__original-pages__afiliaciones_sede.webp',
      imageAlt: 'Asesora en un punto de atención en Armenia Centro'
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
