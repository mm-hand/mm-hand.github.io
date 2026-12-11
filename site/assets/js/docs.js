const docsToc = document.querySelector('.docs-toc');

if (docsToc) {
  const compact = window.matchMedia('(max-width: 860px)'); // Match docs.css.
  const header = document.querySelector('.site-header');
  const summary = docsToc.querySelector('summary');
  const entries = Array.from(docsToc.querySelectorAll('nav a'), link => ({
    link,
    heading: document.getElementById(link.hash.slice(1)),
  }));
  let current;
  let pending = false;

  function updateCurrentSection() {
    pending = false;
    const top = (compact.matches ? docsToc : header).getBoundingClientRect().bottom + 26;
    let active;
    for (const { link, heading } of entries) {
      if (!heading) continue;
      if (heading.getBoundingClientRect().top > top) break;
      active = link;
    }
    if (active === current) return;
    current?.removeAttribute('aria-current');
    active?.setAttribute('aria-current', 'location');
    current = active;
  }

  function scheduleUpdate() {
    if (!pending) {
      pending = true;
      requestAnimationFrame(updateCurrentSection);
    }
  }

  function setLayout() {
    docsToc.open = !compact.matches;
    scheduleUpdate();
  }

  docsToc.addEventListener('click', event => {
    if (compact.matches && event.target.closest('a[href^="#"]') &&
        !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      docsToc.open = false;
    }
  });
  docsToc.addEventListener('keydown', event => {
    if (event.key === 'Escape' && docsToc.open) {
      docsToc.open = false;
      summary.focus();
    }
  });
  compact.addEventListener('change', setLayout);
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate);
  setLayout();
}

const figureImages = Array.from(document.querySelectorAll('.docs-article .docs-figure img'));

if (figureImages.length && typeof HTMLDialogElement === 'function') {
  const isZh = document.documentElement.lang.startsWith('zh');
  const text = isZh ? {
    zoomHint: '点击放大查看',
    zoomAction: '放大查看图片',
    closeLabel: '关闭大图',
  } : {
    zoomHint: 'Click to enlarge',
    zoomAction: 'Enlarge image',
    closeLabel: 'Close enlarged image',
  };

  const dialog = document.createElement('dialog');
  dialog.className = 'docs-lightbox';
  dialog.setAttribute('aria-modal', 'true');

  const frame = document.createElement('div');
  frame.className = 'docs-lightbox-frame';

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'docs-lightbox-close';
  closeBtn.setAttribute('aria-label', text.closeLabel);
  closeBtn.textContent = '×';

  const fullImg = document.createElement('img');
  fullImg.className = 'docs-lightbox-img';
  fullImg.decoding = 'async';

  const captionEl = document.createElement('p');
  captionEl.className = 'docs-lightbox-caption';

  frame.append(closeBtn, fullImg, captionEl);
  dialog.append(frame);
  document.body.append(dialog);

  let lastTrigger = null;

  function openLightbox(img) {
    lastTrigger = img;
    fullImg.src = img.currentSrc || img.src;
    fullImg.alt = img.alt || '';
    const figcaption = img.closest('figure')?.querySelector('figcaption');
    const captionText = figcaption ? figcaption.textContent.trim() : (img.alt || '');
    captionEl.textContent = captionText;
    captionEl.hidden = !captionText;
    dialog.showModal();
    closeBtn.focus();
  }

  closeBtn.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (lastTrigger && lastTrigger.isConnected) lastTrigger.focus();
    lastTrigger = null;
  });

  for (const img of figureImages) {
    img.classList.add('docs-zoomable');
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.title = text.zoomHint;
    const desc = img.alt ? `${text.zoomAction}: ${img.alt}` : text.zoomAction;
    img.setAttribute('aria-label', desc);
    img.addEventListener('click', () => openLightbox(img));
    img.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openLightbox(img);
      }
    });
  }
}
