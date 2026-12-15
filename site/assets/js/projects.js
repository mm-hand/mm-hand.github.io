(() => {
  'use strict';
  const zh = document.documentElement.lang.startsWith('zh');
  const text = (en, cn) => zh ? cn : en;

  for (const button of document.querySelectorAll('[data-copy]')) {
    const code = button.closest('.command').querySelector('code');
    const initial = button.textContent;
    button.hidden = false;
    let feedback;
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(code.textContent);
        button.textContent = text('Copied', '已复制');
      } catch {
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(code);
        selection.removeAllRanges();
        selection.addRange(range);
        button.textContent = text('Selected · copy manually', '已选中，请手动复制');
      }
      clearTimeout(feedback);
      feedback = setTimeout(() => button.textContent = initial, 2300);
    });
  }

  // Keep language switching on the step in view, including after manual scrolling.
  const links = Array.from(document.querySelectorAll('.steps-nav nav a'));
  const peer = document.querySelector('[data-lang-switch]');
  const peerPage = peer.href.split('#')[0];
  const steps = [...links.map(a => document.querySelector(a.hash)), document.querySelector('#share')];
  let pending = false;
  function updateStep() {
    pending = false;
    const atBottom = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    const nearEnd = ['#help', '#share'].includes(location.hash);
    const step = atBottom && nearEnd
      ? document.querySelector(location.hash)
      : steps.filter(s => s.getBoundingClientRect().top < 160).pop();
    for (const link of links) {
      if (link.hash === '#' + step?.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    peer.href = peerPage + (step ? '#' + step.id : '');
  }
  function schedule() {
    if (!pending) {
      pending = true;
      requestAnimationFrame(updateStep);
    }
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('hashchange', schedule);
  updateStep();

  // Manual scratchpad only: no camera, storage, network or hardware access.
  const tally = document.querySelector('.trials');
  const results = [];
  function showTally() {
    const count = results.filter(Boolean).length;
    tally.querySelector('output').textContent = text(`${results.length}/5 trials · ${count} held`, `已试 ${results.length}/5 · 成功 ${count} 次`);
    const marks = Array.from({ length: 5 }, (_, i) => {
      const span = document.createElement('span');
      if (i >= results.length) span.textContent = i + 1;
      else {
        span.className = results[i] ? 'hit' : 'miss';
        span.textContent = results[i] ? '✓' : '×';
      }
      return span;
    });
    tally.querySelector('.marks').replaceChildren(...marks);
    for (const button of tally.querySelectorAll('[data-hit],[data-miss]')) button.disabled = results.length >= 5;
    for (const button of tally.querySelectorAll('[data-back],[data-reset]')) button.disabled = results.length === 0;
  }
  tally.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-reset')) results.length = 0;
    else if (button.hasAttribute('data-back')) results.pop();
    else if (results.length < 5) results.push(button.hasAttribute('data-hit'));
    showTally();
  });
  tally.hidden = false;
  showTally();
})();
