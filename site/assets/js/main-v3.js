// 移动端导航菜单。
const menuToggle = document.querySelector('[data-menu-toggle]');
const navLinks = document.querySelector('[data-nav-links]');

if (menuToggle && navLinks) {
  menuToggle.addEventListener('click', () => {
    const opened = navLinks.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(opened));
  });

  navLinks.addEventListener('click', event => {
    if (event.target.closest('a')) {
      navLinks.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
    }
  });
}

// Keep the current section when following the static link to the other language.
const languageLink = document.querySelector('[data-lang-switch]');
if (languageLink) {
  const peer = languageLink.getAttribute('href');
  function syncLanguageLink() {
    languageLink.setAttribute('href', peer + window.location.hash);
  }
  window.addEventListener('hashchange', syncLanguageLink);
  syncLanguageLink();
}

const isChinese = document.documentElement.lang.startsWith('zh');

// 滚动进入视口时播放轻量入场动画。
const revealItems = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -50px' });
  revealItems.forEach(item => revealObserver.observe(item));
} else {
  revealItems.forEach(item => item.classList.add('is-visible'));
}

// Gesture carousel with automatic rotation and manual controls.
const carousel = document.querySelector('[data-carousel]');

if (carousel) {
  const track = carousel.querySelector('[data-carousel-track]');
  const viewport = track.parentElement;
  const slides = Array.from(track.children);
  const playButton = carousel.querySelector('[data-carousel-play]');
  const dotsRoot = carousel.querySelector('[data-carousel-dots]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function copySlide(slide) {
    const copy = slide.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    return copy;
  }

  // Keep neighboring slides visible when the track crosses either end.
  const before = slides.slice(-2).map(copySlide);
  track.prepend(...before);
  track.append(...slides.slice(0, 5).map(copySlide));

  // Detached carousel clones can fetch even lazy images before the gallery is visible.
  function loadSlides() {
    for (const img of track.querySelectorAll('img[data-src]')) {
      img.src = img.dataset.src;
    }
  }
  if ('IntersectionObserver' in window) {
    const loader = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      loader.disconnect();
      loadSlides();
    }, { rootMargin: '400px 0px' });
    loader.observe(viewport);
  } else {
    loadSlides();
  }

  const first = before.length;
  const last = first + slides.length - 1;
  let position = first;
  let playing = !reducedMotion.matches;
  let inView = !('IntersectionObserver' in window);
  let drag = null;
  let rotationTimer;

  const dots = slides.map((_, index) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'carousel-dot';
    dot.setAttribute('aria-label', isChinese
      ? `查看手势 ${index + 1} / ${slides.length}`
      : `Show gesture ${index + 1} of ${slides.length}`);
    dot.addEventListener('click', () => {
      finishLoop();
      position = first + index;
      renderPosition(!reducedMotion.matches);
      scheduleRotation();
    });
    return dot;
  });
  dotsRoot.append(...dots);

  function renderPosition(animate) {
    track.classList.toggle('instant', !animate);
    track.style.transform = `translateX(${-track.children[position].offsetLeft}px)`;
    if (!animate) {
      // Commit the new offset before restoring transitions.
      void track.offsetWidth;
      track.classList.remove('instant');
    }
    const active = (position - first + slides.length) % slides.length;
    dots.forEach((dot, index) => {
      dot.classList.toggle('active', index === active);
      if (index === active) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
  }

  function finishLoop() {
    if (position >= first && position <= last) return;
    position = position < first ? last : first;
    renderPosition(false);
  }

  function advance(direction) {
    finishLoop();
    position += direction;
    renderPosition(!reducedMotion.matches);
    if (reducedMotion.matches) finishLoop();
    scheduleRotation();
  }

  function scheduleRotation() {
    window.clearTimeout(rotationTimer);
    if (playing && inView && !document.hidden && !drag) {
      rotationTimer = window.setTimeout(() => advance(1), 2000);
    }
  }

  function setPlaying(value) {
    playing = value;
    playButton.setAttribute('aria-label', playing
      ? (isChinese ? '暂停轮播' : 'Pause slideshow')
      : (isChinese ? '播放轮播' : 'Play slideshow'));
    playButton.firstElementChild.textContent = playing ? 'Ⅱ' : '▶';
    scheduleRotation();
  }

  playButton.addEventListener('click', () => setPlaying(!playing));
  carousel.querySelector('[data-carousel-prev]').addEventListener('click', () => advance(-1));
  carousel.querySelector('[data-carousel-next]').addEventListener('click', () => advance(1));
  track.addEventListener('transitionend', event => {
    if (event.target === track && event.propertyName === 'transform') finishLoop();
  });

  carousel.addEventListener('focusin', event => {
    if (event.target.matches(':focus-visible') && !carousel.contains(event.relatedTarget)) setPlaying(false);
  });

  track.addEventListener('dragstart', event => event.preventDefault());
  track.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX };
    track.classList.add('dragging');
    track.setPointerCapture(event.pointerId);
    scheduleRotation();
  });

  function endDrag(event, swipe) {
    if (drag?.id !== event.pointerId) return;
    const distance = event.clientX - drag.x;
    drag = null;
    track.classList.remove('dragging');
    if (swipe && Math.abs(distance) > 45) advance(distance < 0 ? 1 : -1);
    else scheduleRotation();
  }

  track.addEventListener('pointerup', event => endDrag(event, true));
  track.addEventListener('pointercancel', event => endDrag(event, false));
  track.addEventListener('lostpointercapture', event => endDrag(event, false));
  window.addEventListener('resize', () => {
    finishLoop();
    renderPosition(false);
    scheduleRotation();
  });
  document.addEventListener('visibilitychange', scheduleRotation);
  reducedMotion.addEventListener('change', event => {
    if (event.matches) setPlaying(false);
  });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= .25;
      scheduleRotation();
    }, { threshold: .25 });
    observer.observe(viewport);
  }

  renderPosition(false);
  setPlaying(playing);
}

// 显示本地 3D 模型加载状态。
const handModel = document.querySelector('.hand-model');
const modelStatus = document.querySelector('[data-model-status]');
if (handModel && modelStatus) {
  handModel.addEventListener('load', () => modelStatus.classList.add('loaded'));
  handModel.addEventListener('error', () => {
    modelStatus.textContent = isChinese ? '3D 模型加载失败，请刷新页面重试。' : 'The 3D model could not be loaded. Please refresh the page.';
    modelStatus.classList.add('error');
  });
  window.setTimeout(() => {
    if (!customElements.get('model-viewer')) {
      modelStatus.textContent = isChinese ? '请通过本地 HTTP 服务或 GitHub Pages 打开页面来查看 3D 模型。' : 'Open this site through a local server or GitHub Pages to view the 3D model.';
      modelStatus.classList.add('error');
    }
  }, 8000);
}

const year = document.querySelector('[data-current-year]');
if (year) year.textContent = new Date().getFullYear();
