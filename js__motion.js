/* ==========================================================================
   CAPA DE MOVIMIENTO · Servicios Integrales
   Cada efecto es independiente y va en try/catch: una falla nunca rompe el
   sitio. Los titulares siempre terminan visibles (respaldo por tiempo).
   ========================================================================== */
(() => {
  'use strict';

  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const fine = !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
  const small = window.innerWidth < 700;
  const safe = (fn) => { try { fn(); } catch (error) { /* capa decorativa: nunca debe romper la página */ } };
  const el = (tag, className, styles) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (styles) Object.keys(styles).forEach((key) => node.style.setProperty(key, styles[key]));
    node.setAttribute('aria-hidden', 'true');
    return node;
  };
  const ensureRelative = (node) => {
    if (window.getComputedStyle(node).position === 'static') node.style.position = 'relative';
  };

  const hero = document.querySelector('.hero');

  /* 1 + 2 · Orbes de luz y foco que sigue al puntero en la portada */
  safe(() => {
    if (!hero) return;
    const orbs = el('div', 'fx-orbs');
    [
      ['#20c6b8', 46, -8, 4, '9vw', '7vh', 19],
      ['#3f7dff', 38, 62, -8, '-8vw', '10vh', 23],
      ['#8aeaff', 26, 30, 54, '10vw', '-8vh', 17]
    ].forEach(([color, size, left, top, x, y, dur]) => {
      orbs.appendChild(el('span', 'fx-orb', {
        '--c': color, '--x': x, '--y': y, '--d': `${dur}s`,
        width: `${size}vw`, height: `${size}vw`, left: `${left}%`, top: `${top}%`
      }));
    });
    const shade = hero.querySelector('.hero-shade');
    if (shade && shade.nextSibling) hero.insertBefore(orbs, shade.nextSibling);
    else hero.appendChild(orbs);

    if (fine) {
      const spot = el('div', 'fx-spot');
      hero.insertBefore(spot, orbs.nextSibling);
      let raf = 0;
      hero.addEventListener('pointermove', (event) => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          const rect = hero.getBoundingClientRect();
          spot.style.setProperty('--sx', `${event.clientX - rect.left}px`);
          spot.style.setProperty('--sy', `${event.clientY - rect.top}px`);
        });
      }, { passive: true });
    }
  });

  /* 3 · Titulares palabra por palabra */
  safe(() => {
    const headings = $$('main h2').filter((h) => !h.closest('.hero'));
    headings.forEach((heading) => {
      let index = 0;
      const walk = (node) => {
        Array.from(node.childNodes).forEach((child) => {
          if (child.nodeType === 3) {
            const fragment = document.createDocumentFragment();
            child.textContent.split(/(\s+)/).forEach((part) => {
              if (!part) return;
              if (/^\s+$/.test(part)) { fragment.appendChild(document.createTextNode(part)); return; }
              const word = document.createElement('span');
              word.className = 'fx-word';
              word.style.setProperty('--wd', `${Math.min(index++, 10) * 65}ms`);
              word.textContent = part;
              fragment.appendChild(word);
            });
            child.replaceWith(fragment);
          } else if (child.nodeType === 1 && child.tagName !== 'BR' && !child.classList.contains('fx-word')) {
            walk(child);
          }
        });
      };
      walk(heading);
      heading.classList.add('fx-split', 'fx-hide');
    });

    const pending = () => headings.filter((h) => !h.classList.contains('fx-in'));
    const check = () => {
      const limit = (window.innerHeight || 800) * 0.92;
      pending().forEach((h) => { if (h.getBoundingClientRect().top < limit) h.classList.add('fx-in'); });
    };
    ['scroll', 'resize', 'orientationchange', 'touchmove', 'load', 'pageshow', 'hashchange']
      .forEach((name) => window.addEventListener(name, check, { passive: true }));
    const timer = window.setInterval(() => { check(); if (!pending().length) window.clearInterval(timer); }, 400);
    check();
    // Respaldo final: ningún titular se queda oculto.
    window.addEventListener('load', () => window.setTimeout(() => {
      pending().forEach((h) => { if (h.getBoundingClientRect().top < (window.innerHeight || 800) * 3) h.classList.add('fx-in'); });
    }, 5000));
  });

  /* 4 · Tarjetas con inclinación 3D y brillo (solo computador) */
  safe(() => {
    if (!fine) return;
    $$('.service-card, .stat-card, .review-card, .selected-location-card, .benefits article').forEach((card) => {
      ensureRelative(card);
      card.classList.add('fx-tilt');
      card.appendChild(el('i', 'fx-glare'));
      let raf = 0;
      card.addEventListener('pointermove', (event) => {
        if (event.pointerType === 'touch') return;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          const rect = card.getBoundingClientRect();
          const px = (event.clientX - rect.left) / rect.width;
          const py = (event.clientY - rect.top) / rect.height;
          card.style.setProperty('--ry', `${((px - 0.5) * 8).toFixed(2)}deg`);
          card.style.setProperty('--rx', `${((0.5 - py) * 6).toFixed(2)}deg`);
          card.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
          card.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
          card.classList.add('fx-tilting');
        });
      }, { passive: true });
      card.addEventListener('pointerleave', () => {
        cancelAnimationFrame(raf);
        card.classList.remove('fx-tilting');
      });
    });
  });

  /* 5 · Botones magnéticos (computador) y onda al tocar (todos) */
  safe(() => {
    const buttons = $$('.button, .more-button');
    buttons.forEach((button) => {
      button.addEventListener('pointerdown', (event) => {
        const rect = button.getBoundingClientRect();
        const ripple = document.createElement('span');
        ripple.className = 'fx-ripple';
        ripple.style.left = `${event.clientX - rect.left}px`;
        ripple.style.top = `${event.clientY - rect.top}px`;
        button.appendChild(ripple);
        window.setTimeout(() => ripple.remove(), 800);
      }, { passive: true });

      if (!fine || button.classList.contains('scroll-reveal') || button.type === 'submit') return;
      button.classList.add('fx-magnetic');
      button.addEventListener('pointermove', (event) => {
        const rect = button.getBoundingClientRect();
        const dx = event.clientX - (rect.left + rect.width / 2);
        const dy = event.clientY - (rect.top + rect.height / 2);
        button.classList.add('fx-pull');
        button.style.setProperty('--tx', `${(dx * 0.18).toFixed(1)}px`);
        button.style.setProperty('--ty', `${(dy * 0.28).toFixed(1)}px`);
      }, { passive: true });
      button.addEventListener('pointerleave', () => {
        button.classList.remove('fx-pull');
        button.style.setProperty('--tx', '0px');
        button.style.setProperty('--ty', '0px');
      });
    });
  });

  /* 6 · Borde de luz giratorio en tarjetas destacadas */
  safe(() => {
    $$('.featured-card, .selected-location-card').forEach((card) => {
      ensureRelative(card);
      card.appendChild(el('i', 'fx-border'));
    });
  });

  /* 7 · Burbujas de luz subiendo en las secciones azules */
  safe(() => {
    $$('.entity-gallery, .spotlight').forEach((section) => {
      ensureRelative(section);
      const layer = el('div', 'fx-dots');
      const total = small ? 9 : 18;
      for (let i = 0; i < total; i += 1) {
        const size = 3 + Math.random() * 7;
        layer.appendChild(el('span', 'fx-dot', {
          left: `${(Math.random() * 100).toFixed(1)}%`,
          width: `${size.toFixed(1)}px`, height: `${size.toFixed(1)}px`,
          '--dx': `${(Math.random() * 90 - 45).toFixed(0)}px`,
          '--d': `${(11 + Math.random() * 11).toFixed(1)}s`,
          '--dl': `-${(Math.random() * 20).toFixed(1)}s`
        }));
      }
      section.insertBefore(layer, section.firstChild);
    });
  });

  /* Pausa las animaciones infinitas cuando no están a la vista (ahorra batería) */
  safe(() => {
    if (!('IntersectionObserver' in window)) return;
    const targets = $$('.fx-dots, .fx-orbs, .featured-card, .selected-location-card');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const host = entry.target.classList.contains('fx-orbs') ? hero : entry.target.closest('section') || entry.target;
        (host || entry.target).classList.toggle('fx-off', !entry.isIntersecting);
      });
    }, { rootMargin: '120px' });
    targets.forEach((target) => observer.observe(target));
  });

  /* 8 · Portada: el texto sube un poco más lento al hacer scroll */
  safe(() => {
    if (!hero) return;
    let ticking = false;
    const update = () => {
      ticking = false;
      const y = Math.min(window.scrollY || 0, hero.offsetHeight || 0);
      hero.style.setProperty('--py', `${(y * 0.14).toFixed(1)}px`);
    };
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    }, { passive: true });
    update();
  });
})();
