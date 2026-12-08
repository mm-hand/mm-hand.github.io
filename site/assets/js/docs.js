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
// Keep the reader in the same section when switching languages.
const langSwitch = document.querySelector('[data-lang-switch]');
if (langSwitch) {
  langSwitch.addEventListener('click', () => {
    const base = langSwitch.dataset.langBase;
    if (base) langSwitch.href = base + window.location.hash;
  });
}
