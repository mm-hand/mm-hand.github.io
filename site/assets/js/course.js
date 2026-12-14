(() => {
  'use strict';
  const zh = document.documentElement.lang.startsWith('zh');
  const tr = (en, cn) => zh ? cn : en;
  const courseLinks = Array.from(document.querySelectorAll('[data-href]'));
  const key = id => `mmhand:mini-course:v1:${id}`;
  const id = document.body.dataset.lesson;
  const form = document.querySelector('.self-check form');
  const fields = form ? Array.from(form.querySelectorAll('fieldset')) : [];
  const doneText = tr('Completed', '已完成');
  const start = document.querySelector('[data-start]');
  const previous = new Map();

  function unavailable() {
    document.querySelector('[data-storage]').textContent = tr(
      'Browser storage is unavailable. You can check your answers, but progress may not be saved.',
      '当前浏览器无法保存进度，仍可在本页答题并查看解析。');
  }

  function load(slug) {
    if (previous.has(slug)) return previous.get(slug);
    try {
      const value = JSON.parse(localStorage.getItem(key(slug)));
      if (Array.isArray(value) && value.length === 2 && value.every(n => [0,1,2].includes(n))) return value;
    } catch { unavailable(); }
    return null;
  }

  function progress() {
    let total = 0;
    let firstIncomplete;
    for (const link of courseLinks) {
      const done = !!load(link.dataset.href);
      link.classList.toggle('done', done);
      const time = link.querySelector('[data-time]');
      if (time) time.textContent = done ? `✓ ${doneText}` : tr('20 min','20 分钟');
      if (done) total++;
      else firstIncomplete ??= link;
    }
    document.querySelector('[data-total]').textContent = `${total} / ${courseLinks.length}`;
    document.querySelector('progress').value = total;
    if (start) {
      start.href = (firstIncomplete || courseLinks[0]).href;
      const label = !total ? tr('Start course','开始学习') : firstIncomplete ? tr('Continue','继续学习') : tr('Review course','回顾课程');
      start.firstChild.nodeValue = label + ' ';
    }
  }

  function renderAnswers(answers) {
    let score = 0;
    fields.forEach((field, index) => {
      const correct = Number(field.dataset.answer);
      const ok = answers?.[index] === correct;
      if (ok) score++;
      field.querySelectorAll('label').forEach((label, option) => {
        label.classList.toggle('right', Boolean(answers) && option === correct);
        label.classList.toggle('wrong', !ok && option === answers?.[index]);
      });
      const reveal = field.querySelector('.explanation');
      reveal.hidden = !answers;
      reveal.classList.toggle('retry', !ok);
      reveal.querySelector('strong').textContent = ok ? tr('Correct.','正确。') : tr(`Answer: ${correct+1}.`,`正确选项：第 ${correct+1} 项。`);
    });
    form.querySelector('output').textContent = answers ? `${score} / 2 · ${tr('Lesson complete','本讲已完成')}` : '';
    form.querySelector('button').textContent = answers ? tr('Check again','再次提交') : tr('Check answers','提交答案');
  }

  function refresh() {
    progress();
    if (!form) return;
    const saved = load(id);
    if (saved) fields.forEach((f,i) => { f.querySelectorAll('input')[saved[i]].checked = true; });
    else form.reset();
    renderAnswers(saved);
  }
  form?.addEventListener('submit', e => {
    e.preventDefault();
    const answers = fields.map(f => Number(f.querySelector(':checked').value));
    try { localStorage.setItem(key(id), JSON.stringify(answers)); }
    catch { previous.set(id, answers); unavailable(); }
    renderAnswers(answers);
    progress();
  });
  form?.addEventListener('change', () => renderAnswers(null));
  document.querySelector('[data-clear]')?.addEventListener('click', () => {
    if (!confirm(tr('Clear all mini course answers on this browser?', '清除本浏览器的全部课程答题记录？'))) return;
    previous.clear();
    try { courseLinks.forEach(a => localStorage.removeItem(key(a.dataset.href))); }
    catch { unavailable(); }
    refresh();
  });
  document.querySelector('[data-copy]')?.addEventListener('click', async e => {
    const button = e.currentTarget;
    const prompt = button.closest('.ask').querySelector('p');
    try {
      await navigator.clipboard.writeText(prompt.textContent);
      button.textContent = tr('Copied','已复制');
    } catch {
      const range = document.createRange();
      range.selectNodeContents(prompt);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      button.textContent = tr('Selected · copy manually','已选中，请手动复制');
    }
    setTimeout(() => { button.textContent = tr('Copy prompt','复制提示词'); }, 2200);
  });
  window.addEventListener('pageshow', e => { if (e.persisted) refresh(); });
  window.addEventListener('storage', e => {
    if (!e.key || e.key === key(id)) refresh();
    else if (e.key.startsWith('mmhand:mini-course:')) progress();
  });
  refresh();
})();
