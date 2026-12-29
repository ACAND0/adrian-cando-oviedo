(function () {
  'use strict';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const experienceCards = Array.from(document.querySelectorAll('.case-study, .career-item, #trayectoria-mapfre'));
  let highlightTimer;
  document.querySelectorAll('#company-track a[data-slide], .case-study .text-link[href^="#trayectoria-"]').forEach(function (link) {
    const fromCompanyTrack = link.hasAttribute('data-slide');
    const related = link.dataset.relatedCases || '';
    const targets = new Set([link.hash.slice(1), ...related.split(' ').filter(Boolean)]);
    link.addEventListener('click', function (event) {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      window.clearTimeout(highlightTimer);
      experienceCards.forEach(function (card) {
        const selected = targets.has(card.id);
        const details = card.querySelector('details');
        if (details && (fromCompanyTrack || selected)) details.open = selected;
        card.classList.toggle('is-referenced', selected);
      });
      highlightTimer = window.setTimeout(function () {
        experienceCards.forEach(function (card) { card.classList.remove('is-referenced'); });
      }, 4600);
    });
  });
  document.querySelectorAll('[data-carousel]').forEach(function (carousel) {
    const track = carousel.querySelector('.carousel-track');
    const slides = Array.from(track.querySelectorAll('[data-slide]'));
    const hero = carousel.dataset.carouselKind === 'hero';
    if (!slides.length) return;
    carousel.setAttribute('role', 'region');
    const heading = carousel.querySelector('h2');
    if (!carousel.hasAttribute('aria-label') && heading) carousel.setAttribute('aria-labelledby', heading.id);

    const status = document.createElement('p');
    status.className = 'visually-hidden';
    status.id = track.id + '-status';
    status.setAttribute('role', 'status');
    status.textContent = hero
      ? 'Movimiento automático. Se pausa al pasar el puntero o al enfocar. Usa las flechas, Inicio y Fin para recorrerlo; Espacio para pausar.'
      : 'Cinta infinita a velocidad constante. Enfoca la cinta para detenerla; usa flechas, Inicio y Fin para recorrerla y Espacio para pausar.';
    carousel.appendChild(status);
    track.setAttribute('aria-describedby', status.id);
    let active = 0;
    let hovered = false;
    let focused = false;
    let touching = false;
    let manuallyPaused = false;
    let visible = false;
    let frame = 0;
    let timer = 0;
    let resumeTimer = 0;
    let lastTime = 0;
    let position = 0;
    let loopWidth = 0;
    const copies = [];
    let pointer = null;
    let hoveredCopy = null;

    function copyAt(x, y) {
      return copies.find(function (copy) {
        if (!copy.classList.contains('company-slide')) return false;
        const bounds = copy.getBoundingClientRect();
        return x >= bounds.left && x < bounds.right && y >= bounds.top && y < bounds.bottom;
      });
    }
    function updateCopyHover() {
      const current = pointer ? copyAt(pointer.x, pointer.y) : null;
      if (hoveredCopy !== current) {
        if (hoveredCopy) hoveredCopy.classList.remove('is-hovered');
        if (current) current.classList.add('is-hovered');
        hoveredCopy = current;
      }
      const source = current && slides[Number(current.dataset.sourceIndex)];
      track.classList.toggle('has-copy-link', Boolean(source && source.matches('a[href]')));
    }

    function offset(slide) {
      return slide.getBoundingClientRect().left - track.getBoundingClientRect().left + track.scrollLeft;
    }
    function selectHero(index) {
      active = index;
      slides.forEach(function (slide, i) {
        slide.inert = i !== index;
        slide.setAttribute('aria-hidden', String(i !== index));
      });
    }
    function appendCopy(slide) {
      const copyIndex = copies.length;
      const copy = slide.cloneNode(true);
      copy.removeAttribute('data-slide');
      copy.setAttribute('data-carousel-copy', '');
      copy.dataset.sourceIndex = String(slides.indexOf(slide));
      copy.setAttribute('aria-hidden', 'true');
      copy.inert = true;
      copy.querySelectorAll('[id]').forEach(function (element) {
        const oldId = element.id;
        const newId = oldId + '-copy-' + track.id + '-' + copyIndex;
        element.id = newId;
        copy.querySelectorAll('*').forEach(function (child) {
          Array.from(child.attributes).forEach(function (attribute) {
            if (attribute.value.includes('url(#' + oldId + ')')) child.setAttribute(attribute.name, attribute.value.replaceAll('url(#' + oldId + ')', 'url(#' + newId + ')'));
            if ((attribute.name === 'href' || attribute.name === 'xlink:href') && attribute.value === '#' + oldId) child.setAttribute(attribute.name, '#' + newId);
          });
        });
      });
      copy.querySelectorAll('a,button,[tabindex]').forEach(function (element) { element.tabIndex = -1; });
      if (copy.tagName === 'A') copy.tabIndex = -1;
      track.appendChild(copy);
      copies.push(copy);
    }
    function fillLoop() {
      if (hero) return;
      loopWidth = offset(copies[0]);
      if (loopWidth <= 0) return;
      while (track.scrollWidth < loopWidth + track.clientWidth + 2 && copies.length < slides.length * 8) {
        slides.forEach(appendCopy);
      }
    }
    slides.forEach(function (slide, index) {
      if (slide.tagName !== 'A') {
        slide.setAttribute('role', 'group');
        slide.setAttribute('aria-roledescription', 'diapositiva');
      }
      const image = slide.querySelector('img');
      const name = hero ? '' : ((image && image.alt) || slide.textContent.trim());
      slide.setAttribute('aria-label', (name ? name + ', ' : '') + (index + 1) + ' de ' + slides.length);
      if (!hero) {
        appendCopy(slide);
      }
    });
    function go(index) {
      const target = Math.max(0, Math.min(slides.length - 1, index));
      active = target;
      if (hero) selectHero(target);
      track.scrollTo({ left: offset(slides[target]), behavior: reducedMotion.matches ? 'instant' : 'smooth' });
    }
    function tick(time) {
      const elapsed = lastTime ? Math.min(time - lastTime, 64) : 0;
      lastTime = time;
      position += elapsed * 0.042;
      if (loopWidth > 0) position %= loopWidth;
      track.scrollLeft = position;
      updateCopyHover();
      frame = requestAnimationFrame(tick);
    }
    function syncMotion() {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      frame = 0;
      lastTime = 0;
      fillLoop();
      const paused = reducedMotion.matches || (hero && hovered) || focused || touching || manuallyPaused || !visible || document.hidden;
      carousel.dataset.moving = String(!paused);
      if (paused) return;
      if (hero) {
        timer = window.setTimeout(function () {
          go((active + 1) % slides.length);
          syncMotion();
        }, 6500);
      } else {
        if (loopWidth <= 0) return;
        position = track.scrollLeft % loopWidth;
        track.scrollLeft = position;
        frame = requestAnimationFrame(tick);
      }
    }
    track.addEventListener('keydown', function (event) {
      if (event.key === ' ' && event.target === track) {
        event.preventDefault();
        manuallyPaused = !manuallyPaused;
        status.textContent = manuallyPaused ? 'Movimiento pausado.' : 'Movimiento automático activado al salir del carrusel.';
        syncMotion();
        return;
      }
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      active = slides.reduce(function (closest, slide, index) {
        return Math.abs(offset(slide) - track.scrollLeft) < Math.abs(offset(slides[closest]) - track.scrollLeft) ? index : closest;
      }, 0);
      if (event.key === 'ArrowLeft') go(active - 1);
      if (event.key === 'ArrowRight') go(active + 1);
      if (event.key === 'Home') go(0);
      if (event.key === 'End') go(slides.length - 1);
    });
    track.addEventListener('scroll', function () {
      if (!hero) { updateCopyHover(); return; }
      const closest = slides.reduce(function (current, slide, index) {
        return Math.abs(offset(slide) - track.scrollLeft) < Math.abs(offset(slides[current]) - track.scrollLeft) ? index : current;
      }, 0);
      if (closest !== active) selectHero(closest);
    }, { passive: true });
    if (!hero) {
      track.addEventListener('pointermove', function (event) {
        pointer = { x: event.clientX, y: event.clientY };
        updateCopyHover();
      }, { passive: true });
      track.addEventListener('pointerleave', function () {
        pointer = null;
        updateCopyHover();
      }, { passive: true });
      track.addEventListener('click', function (event) {
        if (!event.isTrusted) return;
        const copy = copyAt(event.clientX, event.clientY);
        const source = copy && slides[Number(copy.dataset.sourceIndex)];
        if (!source || !source.matches('a[href]')) return;
        event.preventDefault();
        if (event.ctrlKey || event.metaKey) window.open(source.href, '_blank', 'noopener');
        else source.click();
      });
    }
    if (hero) {
      track.addEventListener('mouseenter', function () { hovered = true; syncMotion(); });
      track.addEventListener('mouseleave', function () { hovered = false; syncMotion(); });
    }
    carousel.addEventListener('focusin', function (event) {
      focused = true;
      syncMotion();
      const slide = event.target.closest('[data-slide]');
      if (slide && !hero) {
        const box = slide.getBoundingClientRect();
        const bounds = track.getBoundingClientRect();
        if (box.left < bounds.left || box.right > bounds.right) go(slides.indexOf(slide));
      }
    });
    carousel.addEventListener('focusout', function (event) {
      if (!carousel.contains(event.relatedTarget)) { focused = false; syncMotion(); }
    });
    track.addEventListener('pointerdown', function () { touching = true; clearTimeout(resumeTimer); syncMotion(); }, { passive: true });
    function releasePointer() {
      clearTimeout(resumeTimer);
      resumeTimer = window.setTimeout(function () { touching = false; syncMotion(); }, 1500);
    }
    window.addEventListener('pointerup', releasePointer, { passive: true });
    window.addEventListener('pointercancel', releasePointer, { passive: true });
    track.addEventListener('wheel', function () { touching = true; syncMotion(); releasePointer(); }, { passive: true });
    reducedMotion.addEventListener('change', syncMotion);
    document.addEventListener('visibilitychange', syncMotion);
    new ResizeObserver(syncMotion).observe(track);
    new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; syncMotion(); }).observe(carousel);
    if (hero) selectHero(0);
    syncMotion();
  });
})();
