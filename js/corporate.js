(function () {
  'use strict';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('[data-carousel]').forEach(function (carousel) {
    const track = carousel.querySelector('.carousel-track');
    const slides = Array.from(track.querySelectorAll('[data-slide]'));
    const previous = carousel.querySelector('[data-prev]');
    const next = carousel.querySelector('[data-next]');
    const status = carousel.querySelector('[data-carousel-status]');
    const hero = carousel.dataset.carouselKind === 'hero';
    if (!slides.length) return;
    carousel.setAttribute('role', 'region');
    if (!carousel.hasAttribute('aria-label') && carousel.querySelector('h2')) {
      carousel.setAttribute('aria-labelledby', carousel.querySelector('h2').id);
    }
    let active = 0;
    let frame = 0;
    function offset(index) {
      return slides[index].getBoundingClientRect().left - track.getBoundingClientRect().left + track.scrollLeft;
    }
    function update() {
      frame = 0;
      const max = Math.max(0, track.scrollWidth - track.clientWidth);
      let closest = 0;
      let distance = Infinity;
      slides.forEach(function (slide, index) {
        const current = Math.abs(offset(index) - track.scrollLeft);
        if (current < distance) { distance = current; closest = index; }
      });
      active = closest;
      previous.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max - 2;
      if (hero) {
        status.textContent = (active + 1) + ' / ' + slides.length;
        slides.forEach(function (slide, index) {
          slide.inert = index !== active;
          slide.setAttribute('aria-hidden', String(index !== active));
        });
      } else {
        const right = track.getBoundingClientRect().right;
        const last = slides.reduce(function (current, slide, index) {
          return slide.getBoundingClientRect().left < right - 3 ? index : current;
        }, active);
        status.textContent = (active + 1) + '–' + (last + 1) + ' / ' + slides.length;
      }
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    function go(index) {
      const target = Math.max(0, Math.min(slides.length - 1, index));
      active = target;
      track.scrollTo({ left: offset(target), behavior: reducedMotion.matches ? 'instant' : 'smooth' });
    }
    previous.addEventListener('click', function () { go(active - 1); });
    next.addEventListener('click', function () { go(active + 1); });
    track.addEventListener('scroll', schedule, { passive: true });
    track.addEventListener('keydown', function (event) {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      if (event.key === 'ArrowLeft') go(active - 1);
      if (event.key === 'ArrowRight') go(active + 1);
      if (event.key === 'Home') go(0);
      if (event.key === 'End') go(slides.length - 1);
    });
    track.addEventListener('focusin', function (event) {
      const slide = event.target.closest('[data-slide]');
      if (slide && !hero) {
        const box = slide.getBoundingClientRect();
        const bounds = track.getBoundingClientRect();
        if (box.left < bounds.left || box.right > bounds.right) go(slides.indexOf(slide));
      }
    });
    slides.forEach(function (slide, index) {
      if (slide.tagName !== 'A') {
        slide.setAttribute('role', 'group');
        slide.setAttribute('aria-roledescription', 'diapositiva');
      }
      const image = slide.querySelector('img');
      const name = hero ? '' : ((image && image.alt) || slide.textContent.trim());
      slide.setAttribute('aria-label', (name ? name + ', ' : '') + (index + 1) + ' de ' + slides.length);
    });
    const observer = new ResizeObserver(schedule);
    observer.observe(track);
    update();
  });
})();
